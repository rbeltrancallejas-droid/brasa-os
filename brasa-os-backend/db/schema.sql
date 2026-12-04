-- =========================================================
-- CONTROL DE VERSIÓN GLOBAL (Domain.version)
-- =========================================================
CREATE TABLE system_meta (
    id          INT PRIMARY KEY CHECK (id = 1),
    version     INT NOT NULL DEFAULT 1
);

INSERT INTO system_meta (id, version) VALUES (1, 1)
ON CONFLICT (id) DO NOTHING;

-- =========================================================
-- SOPORTE: PERSONAL (Staff)
-- =========================================================
CREATE TABLE staff (
    id             VARCHAR(64)  PRIMARY KEY,
    name           VARCHAR(100) NOT NULL,
    role           VARCHAR(30)  NOT NULL,
    pin_hash       TEXT         NOT NULL,
    email          VARCHAR(120) UNIQUE,
    password_hash  TEXT,
    active         BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE user_sessions (
    id          VARCHAR(64) PRIMARY KEY,
    staff_id    VARCHAR(64) NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_user_sessions_staff ON user_sessions(staff_id);
CREATE INDEX idx_user_sessions_expiry ON user_sessions(expires_at);

-- =========================================================
-- MÓDULO 1: COMEDOR Y COMANDAS
-- =========================================================
CREATE TABLE dining_tables (
    id                VARCHAR(64) PRIMARY KEY,
    name              VARCHAR(60) NOT NULL,
    zone              VARCHAR(20) NOT NULL CHECK (zone IN ('Salón', 'Terraza', 'Barra', 'VIP')),
    seats             INT         NOT NULL CHECK (seats > 0),
    status            VARCHAR(25) NOT NULL DEFAULT 'LIBRE'
                      CHECK (status IN (
                        'LIBRE', 'OCUPADA', 'ESPERANDO_ORDEN',
                        'COMIENDO', 'ESPERANDO_CUENTA', 'POR_LIMPIAR', 'RESERVADA'
                      )),
    waiter_id         VARCHAR(64) REFERENCES staff(id) ON DELETE SET NULL,
    guests            INT         NOT NULL DEFAULT 0,
    seated_at         BIGINT,
    order_id          VARCHAR(64),
    merged_into       VARCHAR(64) REFERENCES dining_tables(id) ON DELETE SET NULL,
    reservation_name  VARCHAR(100),
    reservation_time  VARCHAR(20)
);

CREATE TABLE menu_items (
    id         VARCHAR(64)    PRIMARY KEY,
    name       VARCHAR(120)   NOT NULL,
    category   VARCHAR(60)    NOT NULL,
    price      NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    station    VARCHAR(10)    NOT NULL CHECK (station IN ('COCINA', 'BARRA')),
    course     SMALLINT       NOT NULL CHECK (course IN (0, 1, 2, 3)),
    doneness   BOOLEAN        NOT NULL DEFAULT FALSE,
    removable  JSONB          NOT NULL DEFAULT '[]'::jsonb,  -- string[]
    extras     JSONB          NOT NULL DEFAULT '[]'::jsonb,  -- { name, price }[]
    spec       JSONB                                         -- { glass, measures, garnish } | null
);

CREATE TABLE orders (
    id            VARCHAR(64)    PRIMARY KEY,
    table_id      VARCHAR(64)    REFERENCES dining_tables(id) ON DELETE SET NULL,
    label         VARCHAR(80)    NOT NULL,
    waiter_id     VARCHAR(64)    NOT NULL REFERENCES staff(id),
    guests        INT            NOT NULL DEFAULT 1,
    status        VARCHAR(15)    NOT NULL DEFAULT 'ABIERTA'
                  CHECK (status IN ('ABIERTA', 'PAGADA', 'ANULADA')),
    opened_at     BIGINT         NOT NULL,
    closed_at     BIGINT,
    discount_pct  NUMERIC(5, 2)  NOT NULL DEFAULT 0,
    payments      JSONB          NOT NULL DEFAULT '[]'::jsonb, -- Payment[]
    tip           NUMERIC(10, 2) NOT NULL DEFAULT 0,
    tip_method    VARCHAR(20)    CHECK (tip_method IN ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA')),
    shift_id      VARCHAR(64)
);

-- Relación diferida para evitar ciclo entre dining_tables y orders
ALTER TABLE dining_tables
  ADD CONSTRAINT fk_dining_tables_order
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;

CREATE TABLE order_items (
    id            VARCHAR(64)    PRIMARY KEY,
    order_id      VARCHAR(64)    NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id  VARCHAR(64)    NOT NULL REFERENCES menu_items(id),
    name          VARCHAR(120)   NOT NULL,
    price         NUMERIC(10, 2) NOT NULL,
    extras_total  NUMERIC(10, 2) NOT NULL DEFAULT 0,
    extras        JSONB          NOT NULL DEFAULT '[]'::jsonb,
    qty           INT            NOT NULL CHECK (qty > 0),
    seat          INT            NOT NULL DEFAULT 1,
    course        SMALLINT       NOT NULL CHECK (course IN (0, 1, 2, 3)),
    station       VARCHAR(10)    NOT NULL CHECK (station IN ('COCINA', 'BARRA')),
    mods          JSONB          NOT NULL DEFAULT '[]'::jsonb, -- string[]
    allergy       TEXT,
    status        VARCHAR(20)    NOT NULL DEFAULT 'BORRADOR'
                  CHECK (status IN (
                    'BORRADOR', 'RETENIDO', 'EN_PREPARACION',
                    'HECHO', 'LISTO', 'ENTREGADO'
                  )),
    fired_at      BIGINT,
    ready_at      BIGINT
);

-- =========================================================
-- MÓDULO 2: INVENTARIO (PEPS, RECETAS, MERMAS Y COMPRAS)
-- =========================================================
CREATE TABLE ingredients (
    id             VARCHAR(64)    PRIMARY KEY,
    name           VARCHAR(120)   NOT NULL,
    unit           VARCHAR(20)    NOT NULL,
    purchase_unit  VARCHAR(20)    NOT NULL,
    factor         NUMERIC(12, 3) NOT NULL CHECK (factor > 0),
    min            NUMERIC(12, 3) NOT NULL DEFAULT 0,
    critical       NUMERIC(12, 3) NOT NULL DEFAULT 0,
    cost           NUMERIC(10, 4) NOT NULL DEFAULT 0
);

CREATE TABLE menu_item_recipes (
    menu_item_id   VARCHAR(64)    NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    ingredient_id  VARCHAR(64)    NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    qty            NUMERIC(12, 3) NOT NULL CHECK (qty > 0),
    PRIMARY KEY (menu_item_id, ingredient_id)
);

CREATE TABLE ingredient_lots (
    id             VARCHAR(64)    PRIMARY KEY,
    ingredient_id  VARCHAR(64)    NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    qty            NUMERIC(12, 3) NOT NULL CHECK (qty >= 0),
    expires        VARCHAR(20)    NOT NULL -- ISO date string 'YYYY-MM-DD'
);

CREATE TABLE waste_logs (
    id             VARCHAR(64)    PRIMARY KEY,
    ingredient_id  VARCHAR(64)    NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    qty            NUMERIC(12, 3) NOT NULL CHECK (qty > 0),
    reason         VARCHAR(20)    NOT NULL CHECK (reason IN ('DESPERDICIO', 'ROTURA', 'CADUCIDAD')),
    note           TEXT           NOT NULL DEFAULT '',
    at             BIGINT         NOT NULL,
    by             VARCHAR(64)    NOT NULL REFERENCES staff(id)
);

CREATE TABLE purchase_orders (
    id        VARCHAR(64)  PRIMARY KEY,
    supplier  VARCHAR(120) NOT NULL,
    status    VARCHAR(15)  NOT NULL DEFAULT 'BORRADOR'
              CHECK (status IN ('BORRADOR', 'ENVIADA')),
    at        BIGINT       NOT NULL
);

CREATE TABLE purchase_order_lines (
    po_id          VARCHAR(64)    NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    ingredient_id  VARCHAR(64)    NOT NULL REFERENCES ingredients(id),
    qty            NUMERIC(12, 3) NOT NULL CHECK (qty > 0),
    PRIMARY KEY (po_id, ingredient_id)
);

-- =========================================================
-- AUDITORÍA E IDEMPOTENCIA DE EVENTOS (/api/events)
-- =========================================================
CREATE TABLE audit_logs (
    id      VARCHAR(64) PRIMARY KEY,
    at      BIGINT      NOT NULL,
    by      VARCHAR(64) REFERENCES staff(id) ON DELETE SET NULL,
    kind    VARCHAR(20) NOT NULL CHECK (kind IN ('DESCUENTO', 'ANULACION', 'CIERRE_CAJA', 'SESION', 'CAJA')),
    detail  TEXT        NOT NULL
);

CREATE TABLE processed_events (
    event_id    VARCHAR(64) PRIMARY KEY,
    event_type  VARCHAR(40) NOT NULL,
    processed_at BIGINT     NOT NULL
);

-- =========================================================
-- ÍNDICES
-- =========================================================
CREATE INDEX idx_orders_status         ON orders(status);
CREATE INDEX idx_order_items_order     ON order_items(order_id);
CREATE INDEX idx_lots_ingredient_exp   ON ingredient_lots(ingredient_id, expires ASC);
CREATE INDEX idx_waste_ingredient_at   ON waste_logs(ingredient_id, at DESC);

-- =========================================================
-- CAJA, AVISOS Y SESIONES
-- =========================================================
CREATE TABLE cash_shifts (
    id             VARCHAR(64)    PRIMARY KEY,
    cashier_id     VARCHAR(64)    NOT NULL REFERENCES staff(id),
    opened_at      BIGINT         NOT NULL,
    opening_float  NUMERIC(10, 2) NOT NULL CHECK (opening_float >= 0),
    status         VARCHAR(10)    NOT NULL CHECK (status IN ('ABIERTO', 'CERRADO')),
    closing        JSONB
);

CREATE UNIQUE INDEX idx_one_open_cash_shift
    ON cash_shifts (status) WHERE status = 'ABIERTO';

CREATE TABLE cash_movements (
    id        VARCHAR(64)    PRIMARY KEY,
    shift_id  VARCHAR(64)    NOT NULL REFERENCES cash_shifts(id) ON DELETE CASCADE,
    kind      VARCHAR(15)    NOT NULL CHECK (kind IN ('ENTRADA', 'SALIDA', 'DEVOLUCION')),
    amount    NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    note      TEXT           NOT NULL,
    at        BIGINT         NOT NULL
);

ALTER TABLE orders
    ADD CONSTRAINT fk_orders_shift
    FOREIGN KEY (shift_id) REFERENCES cash_shifts(id) ON DELETE SET NULL;

CREATE TABLE notices (
    id        VARCHAR(64) PRIMARY KEY,
    staff_id  VARCHAR(64) NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    text      TEXT        NOT NULL,
    at        BIGINT      NOT NULL,
    read      BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_notices_staff_at ON notices(staff_id, at DESC);