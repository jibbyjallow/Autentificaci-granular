/**
 * utils/asyncHandler.js
 * -----------------------------------------------------
 * Embolcalla un controlador async per propagar errors al
 * middleware d'errors d'Express sense haver de fer try/catch
 * a cada handler.
 * -----------------------------------------------------
 */

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
