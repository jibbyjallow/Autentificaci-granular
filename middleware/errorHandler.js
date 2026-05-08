/**
 * middleware/errorHandler.js
 * -----------------------------------------------------
 * Middleware central de gestió d'errors.
 * Tradueix els errors a respostes JSON consistents.
 * -----------------------------------------------------
 */

const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Error intern del servidor';

  // Mongoose: ObjectId mal format
  if (err.name === 'CastError') {
    status = 400;
    message = `Recurs no trobat (id invàlid: ${err.value})`;
  }

  // Mongoose: clau duplicada
  if (err.code === 11000) {
    status = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'camp';
    message = `Ja existeix un registre amb aquest ${field}`;
  }

  // Mongoose: validació
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }

  // Loggejem només en dev
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.error(`[ERROR ${status}]`, err.stack || err);
  }

  res.status(status).json({
    success: false,
    error: message,
    ...(err.extra || {})
  });
};

module.exports = errorHandler;
