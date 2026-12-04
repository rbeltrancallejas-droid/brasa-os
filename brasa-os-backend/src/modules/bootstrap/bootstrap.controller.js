import { pool } from '../../config/db.js';

export async function getBootstrap(_req, res, next) {
  try {
    const [
      metaRes,
      staffRes,
      tablesRes,
      menuRes,
      recipesRes,
      ordersRes,
      orderItemsRes,
      ingredientsRes,
      lotsRes,
      wasteRes,
      poRes,
      poLinesRes,
      auditRes,
      shiftsRes,
      shiftMovementsRes,
      noticesRes,
    ] = await Promise.all([
      pool.query('SELECT version FROM system_meta WHERE id = 1'),
      pool.query('SELECT id, name, role, email FROM staff WHERE active = TRUE ORDER BY name'),
      pool.query('SELECT * FROM dining_tables ORDER BY id'),
      pool.query('SELECT * FROM menu_items ORDER BY category, name'),
      pool.query('SELECT menu_item_id, ingredient_id, qty FROM menu_item_recipes'),
      pool.query('SELECT * FROM orders ORDER BY opened_at DESC'),
      pool.query('SELECT * FROM order_items'),
      pool.query('SELECT * FROM ingredients ORDER BY name'),
      pool.query('SELECT * FROM ingredient_lots WHERE qty > 0 ORDER BY expires ASC'),
      pool.query('SELECT * FROM waste_logs ORDER BY at DESC LIMIT 100'),
      pool.query('SELECT * FROM purchase_orders ORDER BY at DESC'),
      pool.query('SELECT po_id, ingredient_id, qty FROM purchase_order_lines'),
      pool.query('SELECT * FROM audit_logs ORDER BY at DESC LIMIT 100'),
      pool.query('SELECT * FROM cash_shifts ORDER BY opened_at DESC'),
      pool.query('SELECT * FROM cash_movements ORDER BY at ASC'),
      pool.query('SELECT * FROM notices ORDER BY at DESC LIMIT 500'),
    ]);

    const staff = staffRes.rows.map((s) => ({
      id: s.id,
      name: s.name,
      role: s.role,
      pin: '',
      email: s.email,
      password: null,
    }));

    const tables = tablesRes.rows.map((t) => ({
      id: t.id,
      name: t.name,
      zone: t.zone,
      seats: t.seats,
      status: t.status,
      waiterId: t.waiter_id,
      guests: t.guests,
      seatedAt: t.seated_at,
      orderId: t.order_id,
      mergedInto: t.merged_into,
      reservation: t.reservation_name
        ? { name: t.reservation_name, time: t.reservation_time }
        : null,
    }));

    const menu = menuRes.rows.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      price: m.price,
      station: m.station,
      course: m.course,
      doneness: m.doneness,
      removable: m.removable,
      extras: m.extras,
      spec: m.spec,
      recipe: recipesRes.rows
        .filter((r) => r.menu_item_id === m.id)
        .map((r) => ({ ingredientId: r.ingredient_id, qty: r.qty })),
    }));

    const orders = ordersRes.rows.map((o) => ({
      id: o.id,
      tableId: o.table_id,
      label: o.label,
      waiterId: o.waiter_id,
      guests: o.guests,
      status: o.status,
      openedAt: o.opened_at,
      closedAt: o.closed_at,
      discountPct: o.discount_pct,
      payments: o.payments,
      tip: o.tip,
      tipMethod: o.tip_method,
      shiftId: o.shift_id,
      items: orderItemsRes.rows
        .filter((i) => i.order_id === o.id)
        .map((i) => ({
          id: i.id,
          menuItemId: i.menu_item_id,
          name: i.name,
          price: i.price,
          extrasTotal: i.extras_total,
          extras: i.extras,
          qty: i.qty,
          seat: i.seat,
          course: i.course,
          station: i.station,
          mods: i.mods,
          allergy: i.allergy,
          status: i.status,
          firedAt: i.fired_at,
          readyAt: i.ready_at,
        })),
    }));

    const ingredients = ingredientsRes.rows.map((ing) => ({
      id: ing.id,
      name: ing.name,
      unit: ing.unit,
      purchaseUnit: ing.purchase_unit,
      factor: ing.factor,
      min: ing.min,
      critical: ing.critical,
      cost: ing.cost,
      lots: lotsRes.rows
        .filter((l) => l.ingredient_id === ing.id)
        .map((l) => ({ id: l.id, qty: l.qty, expires: l.expires })),
    }));

    const waste = wasteRes.rows.map((w) => ({
      id: w.id,
      ingredientId: w.ingredient_id,
      qty: w.qty,
      reason: w.reason,
      note: w.note,
      at: w.at,
      by: w.by,
    }));

    const purchaseOrders = poRes.rows.map((po) => ({
      id: po.id,
      supplier: po.supplier,
      status: po.status,
      at: po.at,
      lines: poLinesRes.rows
        .filter((l) => l.po_id === po.id)
        .map((l) => ({ ingredientId: l.ingredient_id, qty: l.qty })),
    }));

    const shifts = shiftsRes.rows.map((shift) => ({
        id: shift.id,
        cashierId: shift.cashier_id,
        openedAt: shift.opened_at,
        openingFloat: shift.opening_float,
        movements: shiftMovementsRes.rows
          .filter((movement) => movement.shift_id === shift.id)
          .map((movement) => ({
            id: movement.id,
            kind: movement.kind,
            amount: movement.amount,
            note: movement.note,
            at: movement.at,
          })),
        status: shift.status,
        closing: shift.closing,
    }));

    const notices = noticesRes.rows.map((notice) => ({
        id: notice.id,
        to: notice.staff_id,
        text: notice.text,
        at: notice.at,
        read: notice.read,
    }));

    res.json({
      version: metaRes.rows[0]?.version ?? 1,
      staff,
      tables,
      menu,
      ingredients,
      orders,
      shifts,
      waste,
      purchaseOrders,
      notices,
      audit: auditRes.rows,
    });
  } catch (err) {
    next(err);
  }
}