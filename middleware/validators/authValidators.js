/**
 * middleware/validators/authValidators.js
 * -----------------------------------------------------
 * Validacions per a les rutes d'autenticació.
 * -----------------------------------------------------
 */

const { body } = require('express-validator');

exports.registerValidator = [
  body('name').trim().notEmpty().withMessage('El nom és obligatori'),
  body('email').trim().isEmail().withMessage('Email invàlid').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Mínim 6 caràcters')
];

exports.loginValidator = [
  body('email').trim().isEmail().withMessage('Email invàlid').normalizeEmail(),
  body('password').notEmpty().withMessage('Contrasenya obligatòria')
];

exports.checkPermissionValidator = [
  body('permission')
    .trim()
    .notEmpty().withMessage('El permís és obligatori')
    .matches(/^[a-z_]+:[a-z_]+$/).withMessage('Format invàlid')
];
