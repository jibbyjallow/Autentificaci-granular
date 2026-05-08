/**
 * middleware/validators/permissionValidators.js
 * -----------------------------------------------------
 * Validacions per a les rutes de permisos.
 * -----------------------------------------------------
 */

const { body, param } = require('express-validator');

exports.createPermissionValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('El nom és obligatori')
    .matches(/^[a-z_]+:[a-z_]+$/).withMessage('Format requerit "categoria:accio"'),
  body('description')
    .trim()
    .notEmpty().withMessage('La descripció és obligatòria')
    .isLength({ max: 200 }).withMessage('La descripció és massa llarga'),
  body('category')
    .trim()
    .notEmpty().withMessage('La categoria és obligatòria')
];

exports.updatePermissionValidator = [
  param('id').isMongoId().withMessage('ID invàlid'),
  body('description')
    .optional()
    .trim()
    .notEmpty().withMessage('La descripció no pot estar buida')
];

exports.idParamValidator = [
  param('id').isMongoId().withMessage('ID invàlid')
];
