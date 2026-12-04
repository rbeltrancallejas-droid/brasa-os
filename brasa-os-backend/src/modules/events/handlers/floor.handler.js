async function consumeFromLots(client, ingredientId, qty) {
  let remaining = Number(qty);
  const { rows: lots } = await client.query(
    `SELECT id, qty FROM ingredient_lots
     WHERE ingredient_id = $1 AND qty > 0
     ORDER BY expires ASC, id ASC
     FOR UPDATE`,
    [ingredientId]
  );

  for (const lot of lots) {
    if (remaining <= 0) break;
    const take = Math.min(Number(lot.qty), remaining);
    await client.query(
      'UPDATE ingredient_lots SET qty = GREATEST(0, ROUND(qty - $2, 2)) WHERE id = $1',
      [lot.id, take]
    );
    remaining -= take;
  }
}

async function consumeRecipes(client, items) {
  for (const item of items) {
    const { rows: recipes } = await client.query(
      'SELECT ingredient_id, qty FROM menu_item_recipes WHERE menu_item_id = $1',
      [item.menu_item_id]
    );
    for (const recipe of recipes) {
      await consumeFromLots(client, recipe.ingredient_id, Number(recipe.qty) * Number(item.qty));
    }
  }
}

export async function handleFloorEvent(client, event) {
  switch (event.type) {
    case 'table/seat': {
      const { rows } = await client.query(
        `SELECT name FROM dining_tables
         WHERE id = $1 AND order_id IS NULL AND status IN ('LIBRE', 'RESERVADA')
         FOR UPDATE`,
        [event.tableId]
      );
      if (!rows[0]) {
        const error = new Error('La mesa ya no está disponible.');
        error.status = 409;
        throw error;
      }
      const orderId = event.id;

      await client.query(
        `INSERT INTO orders (id, table_id, label, waiter_id, guests, status, opened_at)
         VALUES ($1, $2, $3, $4, $5, 'ABIERTA', $6)`,
        [orderId, event.tableId, rows[0].name, event.waiterId, event.guests, event.at]
      );

      await client.query(
        `UPDATE dining_tables
         SET status = 'OCUPADA', waiter_id = $2, guests = $3,
             seated_at = $4, order_id = $5, reservation_name = NULL, reservation_time = NULL
         WHERE id = $1`,
        [event.tableId, event.waiterId, event.guests, event.at, orderId]
      );
      break;
    }

    case 'table/status': {
      if (event.status === 'LIBRE') {
        await client.query(
          `UPDATE dining_tables
           SET status = 'LIBRE', waiter_id = NULL, guests = 0, seated_at = NULL,
               order_id = NULL, merged_into = NULL, reservation_name = NULL, reservation_time = NULL
           WHERE id = $1`,
          [event.tableId]
        );
      } else {
        await client.query(
          'UPDATE dining_tables SET status = $2 WHERE id = $1',
          [event.tableId, event.status]
        );
      }
      break;
    }

    case 'table/waiter': {
      await client.query(
        'UPDATE dining_tables SET waiter_id = $2 WHERE id = $1',
        [event.tableId, event.waiterId]
      );
      await client.query(
        "UPDATE orders SET waiter_id = $2 WHERE table_id = $1 AND status = 'ABIERTA'",
        [event.tableId, event.waiterId]
      );
      break;
    }

    case 'table/merge': {
      const { rowCount } = await client.query(
        `UPDATE dining_tables
         SET merged_into = $2, status = 'OCUPADA',
             waiter_id = (SELECT waiter_id FROM dining_tables WHERE id = $2)
         WHERE id = $1 AND order_id IS NULL AND status = 'LIBRE'`,
        [event.tableId, event.intoId]
      );
      if (rowCount === 0) {
        const error = new Error('La mesa ya no está disponible para unirse.');
        error.status = 409;
        throw error;
      }
      break;
    }

    case 'table/unmerge': {
      await client.query(
        "UPDATE dining_tables SET merged_into = NULL, status = 'LIBRE', waiter_id = NULL WHERE id = $1",
        [event.tableId]
      );
      break;
    }

    case 'table/reserve': {
      await client.query(
        `UPDATE dining_tables
         SET status = 'RESERVADA', reservation_name = $2, reservation_time = $3
         WHERE id = $1`,
        [event.tableId, event.name, event.time]
      );
      break;
    }

    case 'table/transferAll': {
      await client.query(
        'UPDATE dining_tables SET waiter_id = $2 WHERE waiter_id = $1',
        [event.fromWaiterId, event.toWaiterId]
      );
      await client.query(
        "UPDATE orders SET waiter_id = $2 WHERE waiter_id = $1 AND status = 'ABIERTA'",
        [event.fromWaiterId, event.toWaiterId]
      );
      break;
    }

    case 'tab/open': {
      await client.query(
        `INSERT INTO orders (id, table_id, label, waiter_id, guests, status, opened_at)
         VALUES ($1, NULL, $2, $3, 1, 'ABIERTA', $4)`,
        [event.id, `Barra · ${event.name}`, event.staffId, event.at]
      );
      break;
    }

    case 'order/addItem': {
      const i = event.item;
      if (
        !i ||
        typeof i.id !== 'string' ||
        !Number.isInteger(Number(i.qty)) ||
        Number(i.qty) < 1 ||
        !Number.isInteger(Number(i.seat)) ||
        Number(i.seat) < 1 ||
        !Array.isArray(i.extras)
      ) {
        const error = new Error('La partida de la comanda no es válida.');
        error.status = 400;
        throw error;
      }
      const { rows: menuRows } = await client.query(
        'SELECT name, price, course, station, extras FROM menu_items WHERE id = $1',
        [i.menuItemId]
      );
      if (!menuRows[0]) {
        const error = new Error('El producto ya no existe en el menú.');
        error.status = 409;
        throw error;
      }
      const selectedNames = i.extras.map((extra) => extra?.name);
      if (
        selectedNames.some((name) => typeof name !== 'string') ||
        new Set(selectedNames).size !== selectedNames.length
      ) {
        const error = new Error('Los extras seleccionados no son válidos.');
        error.status = 400;
        throw error;
      }
      const extras = selectedNames.map((name) =>
        menuRows[0].extras.find((extra) => extra.name === name)
      );
      if (extras.some((extra) => !extra)) {
        const error = new Error('Uno o más extras ya no están disponibles.');
        error.status = 409;
        throw error;
      }
      const extrasTotal = extras.reduce((sum, extra) => sum + Number(extra.price), 0);
      const { rowCount } = await client.query(
        `INSERT INTO order_items
         (id, order_id, menu_item_id, name, price, extras_total, extras, qty, seat, course, station, mods, allergy, status, fired_at, ready_at)
         SELECT $1::varchar,$2::varchar,$3::varchar,$4::varchar,$5::numeric,$6::numeric,$7::jsonb,$8::integer,$9::integer,$10::smallint,$11::varchar,$12::jsonb,$13::text,$14::varchar,$15::bigint,$16::bigint
         FROM orders WHERE id = $2::varchar AND status = 'ABIERTA' AND $9::integer <= guests`,
        [
          i.id,
          event.orderId,
          i.menuItemId,
          menuRows[0].name,
          menuRows[0].price,
          extrasTotal,
          JSON.stringify(extras),
          i.qty,
          i.seat,
          menuRows[0].course,
          menuRows[0].station,
          JSON.stringify(Array.isArray(i.mods) ? i.mods : []),
          typeof i.allergy === 'string' ? i.allergy : null,
          'BORRADOR',
          null,
          null,
        ]
      );
      if (rowCount === 0) {
        const error = new Error('La cuenta ya no está abierta.');
        error.status = 409;
        throw error;
      }
      break;
    }

    case 'order/removeItem': {
      await client.query(
        "DELETE FROM order_items WHERE id = $1 AND order_id = $2 AND status = 'BORRADOR'",
        [event.itemId, event.orderId]
      );
      break;
    }

    case 'order/send': {
      const { rows: orders } = await client.query(
        "SELECT id FROM orders WHERE id = $1 AND status = 'ABIERTA' FOR UPDATE",
        [event.orderId]
      );
      if (!orders[0]) {
        const error = new Error('La cuenta no existe o ya está cerrada.');
        error.status = 409;
        throw error;
      }
      const { rows: drafts } = await client.query(
        `SELECT id, menu_item_id, qty, station, course
         FROM order_items WHERE order_id = $1 AND status = 'BORRADOR'
         ORDER BY id`,
        [event.orderId]
      );
      if (drafts.length === 0) break;
      const { rows: fired } = await client.query(
        `SELECT MAX(course) AS max_course
         FROM order_items
         WHERE order_id = $1 AND station = 'COCINA'
           AND status IN ('EN_PREPARACION', 'HECHO', 'LISTO', 'ENTREGADO')`,
        [event.orderId]
      );
      const kitchenCourses = drafts
        .filter((item) => item.station === 'COCINA')
        .map((item) => Number(item.course));
      const threshold =
        fired[0].max_course !== null
          ? Number(fired[0].max_course)
          : kitchenCourses.length > 0
            ? Math.min(...kitchenCourses)
            : Number.POSITIVE_INFINITY;
      const toFire = drafts.filter(
        (item) => item.station === 'BARRA' || Number(item.course) <= threshold
      );
      const firedIds = toFire.map((item) => item.id);
      await client.query(
        `UPDATE order_items SET status = 'RETENIDO'
         WHERE order_id = $1 AND status = 'BORRADOR'`,
        [event.orderId]
      );
      if (firedIds.length > 0) {
        await client.query(
          `UPDATE order_items SET status = 'EN_PREPARACION', fired_at = $2
           WHERE id = ANY($1::varchar[])`,
          [firedIds, event.at]
        );
        await consumeRecipes(client, toFire);
      }
      await client.query(
        `UPDATE dining_tables SET status = 'ESPERANDO_ORDEN'
         WHERE order_id = $1 AND status IN ('OCUPADA', 'COMIENDO')`,
        [event.orderId]
      );
      break;
    }

    case 'order/fireNext': {
      const { rows: held } = await client.query(
        `SELECT id, menu_item_id, qty, course
         FROM order_items WHERE order_id = $1 AND status = 'RETENIDO'
         ORDER BY course, id`,
        [event.orderId]
      );
      if (held.length === 0) break;
      const nextCourse = Math.min(...held.map((item) => Number(item.course)));
      const toFire = held.filter((item) => Number(item.course) === nextCourse);
      await client.query(
        `UPDATE order_items
         SET status = 'EN_PREPARACION', fired_at = $2
         WHERE id = ANY($1::varchar[])`,
        [toFire.map((item) => item.id), event.at]
      );
      await consumeRecipes(client, toFire);
      break;
    }

    case 'item/done': {
      await client.query(
        `UPDATE order_items
         SET status = CASE WHEN status = 'EN_PREPARACION' THEN 'HECHO' ELSE 'EN_PREPARACION' END,
             ready_at = CASE WHEN status = 'EN_PREPARACION' THEN $3 ELSE NULL END
         WHERE order_id = $1 AND id = $2 AND status IN ('EN_PREPARACION', 'HECHO')`,
        [event.orderId, event.itemId, event.at]
      );
      break;
    }

    case 'station/bump': {
      const { rows: orders } = await client.query(
        'SELECT waiter_id, label FROM orders WHERE id = $1',
        [event.orderId]
      );
      if (!orders[0]) break;
      const { rowCount } = await client.query(
        `UPDATE order_items
         SET status = 'LISTO', ready_at = COALESCE(ready_at, $3)
         WHERE order_id = $1 AND station = $2
           AND status IN ('EN_PREPARACION', 'HECHO')`,
        [event.orderId, event.station, event.at]
      );
      if (rowCount === 0) break;
      await client.query(
        `INSERT INTO notices (id, staff_id, text, at, read)
         VALUES ($1, $2, $3, $4, FALSE)`,
        [
          `n-${event.id}`,
          orders[0].waiter_id,
          `${orders[0].label}: ${event.station === 'COCINA' ? 'platillos listos en cocina' : 'bebidas listas en barra'}`,
          event.at,
        ]
      );
      break;
    }

    case 'shift/open': {
      const { rows: openShifts } = await client.query(
        "SELECT id FROM cash_shifts WHERE status = 'ABIERTO' FOR UPDATE"
      );
      if (openShifts.length > 0) {
        const error = new Error('Ya existe un turno de caja abierto.');
        error.status = 409;
        throw error;
      }
      await client.query(
        `INSERT INTO cash_shifts (id, cashier_id, opened_at, opening_float, status)
         VALUES ($1, $2, $3, $4, 'ABIERTO')`,
        [event.id, event.cashierId, event.at, event.openingFloat]
      );
      await client.query(
        `INSERT INTO audit_logs (id, at, by, kind, detail)
         VALUES ($1, $2, $3, 'CAJA', $4)`,
        [`a-${event.id}`, event.at, event.by, `Apertura de turno con fondo de $${Number(event.openingFloat).toFixed(2)}`]
      );
      break;
    }

    case 'shift/movement': {
      const { rowCount } = await client.query(
        `INSERT INTO cash_movements (id, shift_id, kind, amount, note, at)
         SELECT $1, id, $3, $4, $5, $6 FROM cash_shifts
         WHERE id = $2 AND status = 'ABIERTO'`,
        [event.id, event.shiftId, event.kind, event.amount, event.note, event.at]
      );
      if (rowCount === 0) {
        const error = new Error('El turno de caja no está abierto.');
        error.status = 409;
        throw error;
      }
      await client.query(
        `INSERT INTO audit_logs (id, at, by, kind, detail)
         VALUES ($1, $2, $3, 'CAJA', $4)`,
        [`a-${event.id}`, event.at, event.by, `${event.kind} $${Number(event.amount).toFixed(2)} · ${event.note}`]
      );
      break;
    }

    case 'shift/close': {
      const { rowCount } = await client.query(
        `UPDATE cash_shifts SET status = 'CERRADO', closing = $2
         WHERE id = $1 AND status = 'ABIERTO'`,
        [event.shiftId, JSON.stringify(event.closing)]
      );
      if (rowCount === 0) {
        const error = new Error('El turno de caja ya no está abierto.');
        error.status = 409;
        throw error;
      }
      await client.query(
        `INSERT INTO audit_logs (id, at, by, kind, detail)
         VALUES ($1, $2, $3, 'CIERRE_CAJA', $4)`,
        [
          `a-${event.id}`,
          event.at,
          event.by,
          `Corte Z · diferencia en efectivo $${(event.closing.countedCash - event.closing.expectedCash).toFixed(2)}${event.closing.note ? ` · ${event.closing.note}` : ''}`,
        ]
      );
      break;
    }

    case 'notice/readAll': {
      await client.query(
        'UPDATE notices SET read = TRUE WHERE staff_id = $1 AND read = FALSE',
        [event.staffId]
      );
      break;
    }

    case 'order/deliver': {
      await client.query(
        `UPDATE order_items SET status = 'ENTREGADO'
         WHERE order_id = $1 AND status = 'LISTO'`,
        [event.orderId]
      );
      await client.query(
        `UPDATE dining_tables SET status = 'COMIENDO'
         WHERE order_id = $1 AND status = 'ESPERANDO_ORDEN'`,
        [event.orderId]
      );
      break;
    }

    case 'order/requestBill': {
      await client.query(
        `UPDATE dining_tables SET status = 'ESPERANDO_CUENTA' WHERE order_id = $1`,
        [event.orderId]
      );
      break;
    }

    case 'order/discount': {
      if (
        !Number.isFinite(Number(event.pct)) ||
        Number(event.pct) < 0 ||
        Number(event.pct) > 100 ||
        typeof event.reason !== 'string' ||
        !event.reason.trim()
      ) {
        const error = new Error('El descuento o su motivo no son válidos.');
        error.status = 400;
        throw error;
      }
      const { rows } = await client.query(
        "UPDATE orders SET discount_pct = $2 WHERE id = $1 AND status = 'ABIERTA' RETURNING label",
        [event.orderId, event.pct]
      );
      if (!rows[0]) {
        const error = new Error('La cuenta no existe o ya está cerrada.');
        error.status = 409;
        throw error;
      }
      await client.query(
        `INSERT INTO audit_logs (id, at, by, kind, detail)
         VALUES ($1, $2, $3, 'DESCUENTO', $4)`,
        [`a-${event.id}`, event.at, event.by, `${rows[0].label}: ${event.pct}% · ${event.reason} · autorizó ${event.authorizedBy}`]
      );
      break;
    }

    case 'order/pay': {
      const methods = new Set(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA']);
      if (
        !Array.isArray(event.payments) ||
        event.payments.length === 0 ||
        event.payments.some(
          (payment) =>
            !payment ||
            typeof payment !== 'object' ||
            !methods.has(payment.method) ||
            !Number.isFinite(Number(payment.amount)) ||
            Number(payment.amount) <= 0 ||
            Math.abs(Number(payment.amount) * 100 - Math.round(Number(payment.amount) * 100)) > 1e-6
        ) ||
        !Number.isFinite(Number(event.tip)) ||
        Number(event.tip) < 0 ||
        (Number(event.tip) > 0 && !methods.has(event.tipMethod))
      ) {
        const error = new Error('Los pagos o la propina no son válidos.');
        error.status = 400;
        throw error;
      }
      const { rows: orders } = await client.query(
        "SELECT discount_pct FROM orders WHERE id = $1 AND status = 'ABIERTA' FOR UPDATE",
        [event.orderId]
      );
      if (!orders[0]) {
        const error = new Error('La cuenta no existe o ya fue cobrada.');
        error.status = 409;
        throw error;
      }
      const { rows: totals } = await client.query(
        `SELECT COALESCE(SUM((price + extras_total) * qty), 0) AS subtotal
         FROM order_items WHERE order_id = $1 AND status <> 'BORRADOR'`,
        [event.orderId]
      );
      const subtotalCents = Math.round(Number(totals[0].subtotal) * 100);
      const dueCents = Math.round(
        subtotalCents * (1 - Number(orders[0].discount_pct) / 100)
      );
      const paidCents = event.payments.reduce(
        (sum, payment) => sum + Math.round(Number(payment.amount) * 100),
        0
      );
      if (paidCents !== dueCents) {
        const error = new Error('El importe de los pagos no coincide con el total de la cuenta.');
        error.status = 409;
        throw error;
      }
      const { rows: shifts } = await client.query(
        "SELECT id FROM cash_shifts WHERE id = $1 AND status = 'ABIERTO' FOR UPDATE",
        [event.shiftId]
      );
      if (!shifts[0]) {
        const error = new Error('No hay un turno de caja abierto para registrar el cobro.');
        error.status = 409;
        throw error;
      }
      const { rowCount } = await client.query(
        `UPDATE orders
         SET status = 'PAGADA', closed_at = $2, payments = $3,
             tip = $4, tip_method = $5, shift_id = $6
         WHERE id = $1 AND status = 'ABIERTA'`,
        [
          event.orderId, event.at, JSON.stringify(event.payments || []),
          event.tip ?? 0, event.tipMethod ?? null, event.shiftId ?? null,
        ]
      );
      if (rowCount === 0) {
        const error = new Error('La cuenta no existe o ya fue cobrada.');
        error.status = 409;
        throw error;
      }
      await client.query(
        `UPDATE dining_tables
         SET status = 'POR_LIMPIAR', order_id = NULL, waiter_id = NULL,
             guests = 0, seated_at = NULL, merged_into = NULL
         WHERE order_id = $1 OR merged_into = (
           SELECT table_id FROM orders WHERE id = $1
         )`,
        [event.orderId]
      );
      break;
    }

    case 'order/void': {
      const { rows } = await client.query(
        `UPDATE orders SET status = 'ANULADA', closed_at = $2
         WHERE id = $1 AND status = 'ABIERTA' RETURNING label`,
        [event.orderId, event.at]
      );
      if (!rows[0]) {
        const error = new Error('La cuenta no existe o ya está cerrada.');
        error.status = 409;
        throw error;
      }
      await client.query(
        `UPDATE dining_tables
         SET status = 'POR_LIMPIAR', waiter_id = NULL, guests = 0, seated_at = NULL,
             order_id = NULL, merged_into = NULL
         WHERE order_id = $1 OR merged_into = (
           SELECT table_id FROM orders WHERE id = $1
         )`,
        [event.orderId]
      );
      await client.query(
        `INSERT INTO audit_logs (id, at, by, kind, detail)
         VALUES ($1, $2, $3, 'ANULACION', $4)`,
        [`a-${event.id}`, event.at, event.by, `${rows[0].label}: ${event.reason} · autorizó ${event.authorizedBy}`]
      );
      break;
    }
  }
}