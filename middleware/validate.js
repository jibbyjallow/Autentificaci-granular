/**
 * middleware/validate.js
 * -----------------------------------------------------
 * Helper per agrupar el resultat de express-validator i
 * retornar 400 si hi ha errors.
 * -----------------------------------------------------
 */

const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Dades invàlides',
      details: errors.array().map((e) => ({
        field: e.path,
        message: e.msg
      }))
    });
  }
  next();
};

module.exports = validate;
