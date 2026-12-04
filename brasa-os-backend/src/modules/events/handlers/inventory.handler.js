export async function handleInventoryEvent(client, event) {
  switch (event.type) {
    case 'inv/receive': {
      const lotId = event.id;
      const { rows } = await client.query(
        'SELECT factor FROM ingredients WHERE id = $1',
        [event.ingredientId]
      );
      if (!rows[0]) {
        const error = new Error('El ingrediente no existe.');
        error.status = 404;
        throw error;
      }
      await client.query(
        `INSERT INTO ingredient_lots (id, ingredient_id, qty, expires)
         VALUES ($1, $2, $3, $4)`,
        [lotId, event.ingredientId, Number(event.qty) * Number(rows[0].factor), event.expires]
      );
      break;
    }

    case 'inv/waste': {
      // Descuento PEPS: primero los lotes más próximos a caducar
      let remaining = Number(event.qty);
      const { rows: lots } = await client.query(
        `SELECT id, qty FROM ingredient_lots
         WHERE ingredient_id = $1 AND qty > 0
         ORDER BY expires ASC`,
        [event.ingredientId]
      );

      for (const lot of lots) {
        if (remaining <= 0) break;
        const take = Math.min(lot.qty, remaining);
        await client.query(
          'UPDATE ingredient_lots SET qty = GREATEST(0, ROUND(qty - $2, 2)) WHERE id = $1',
          [lot.id, take]
        );
        remaining -= take;
      }

      await client.query(
        `INSERT INTO waste_logs (id, ingredient_id, qty, reason, note, at, by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [event.id, event.ingredientId, event.qty, event.reason, event.note || '', event.at, event.by]
      );
      break;
    }

    case 'po/create': {
      const poId = event.id;
      await client.query(
        `INSERT INTO purchase_orders (id, supplier, status, at)
         VALUES ($1, $2, 'BORRADOR', $3)`,
        [poId, event.supplier, event.at]
      );

      for (const line of event.lines || []) {
        await client.query(
          `INSERT INTO purchase_order_lines (po_id, ingredient_id, qty)
           VALUES ($1, $2, $3)`,
          [poId, line.ingredientId, line.qty]
        );
      }
      break;
    }

    case 'po/send': {
      await client.query(
        "UPDATE purchase_orders SET status = 'ENVIADA' WHERE id = $1",
        [event.poId]
      );
      break;
    }

    case 'po/discard': {
      await client.query('DELETE FROM purchase_orders WHERE id = $1', [event.poId]);
      break;
    }
  }
}