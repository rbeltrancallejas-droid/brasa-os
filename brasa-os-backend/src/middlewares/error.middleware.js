export function errorMiddleware(err, _req, res, _next) {
  console.error('[API Error]', err);
  const databaseStatus = {
    '23503': 400,
    '23505': 409,
    '23514': 400,
    '40001': 409,
  }[err.code];
  const status = err.status || databaseStatus || 500;
  const message =
    err.status && err.status < 500
      ? err.message
      : databaseStatus === 409
        ? 'El registro ya fue actualizado por otra operación.'
        : databaseStatus === 400
          ? 'Los datos enviados no cumplen las reglas del sistema.'
          : err.status === 503
            ? err.message
            : 'Error interno del servidor.';
  res.status(status).json({
    message,
  });
}