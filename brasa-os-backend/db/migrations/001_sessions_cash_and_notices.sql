CREATE TABLE IF NOT EXISTS user_sessions (
    id          VARCHAR(64) PRIMARY KEY,
    staff_id    VARCHAR(64) NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_staff ON user_sessions(staff_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expiry ON user_sessions(expires_at);

CREATE TABLE IF NOT EXISTS cash_shifts (
    id             VARCHAR(64)    PRIMARY KEY,
    cashier_id     VARCHAR(64)    NOT NULL REFERENCES staff(id),
    opened_at      BIGINT         NOT NULL,
    opening_float  NUMERIC(10, 2) NOT NULL CHECK (opening_float >= 0),
    status         VARCHAR(10)    NOT NULL CHECK (status IN ('ABIERTO', 'CERRADO')),
    closing        JSONB
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_open_cash_shift
    ON cash_shifts (status) WHERE status = 'ABIERTO';

CREATE TABLE IF NOT EXISTS cash_movements (
    id        VARCHAR(64)    PRIMARY KEY,
    shift_id  VARCHAR(64)    NOT NULL REFERENCES cash_shifts(id) ON DELETE CASCADE,
    kind      VARCHAR(15)    NOT NULL CHECK (kind IN ('ENTRADA', 'SALIDA', 'DEVOLUCION')),
    amount    NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    note      TEXT           NOT NULL,
    at        BIGINT         NOT NULL
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_orders_shift'
    ) THEN
        ALTER TABLE orders
            ADD CONSTRAINT fk_orders_shift
            FOREIGN KEY (shift_id) REFERENCES cash_shifts(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS notices (
    id        VARCHAR(64) PRIMARY KEY,
    staff_id  VARCHAR(64) NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    text      TEXT        NOT NULL,
    at        BIGINT      NOT NULL,
    read      BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_notices_staff_at ON notices(staff_id, at DESC);
