/**
 * middleware/validators/roleValidators.js
 * -----------------------------------------------------
 * Validacions per a les rutes de rols.
 * -----------------------------------------------------
 */

const { body, param } = require('express-validator');

exports.createRoleValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('El nom del rol és obligatori')
    .isLength({ min: 2, max: 40 }).withMessage('Longitud invàlida (2-40)')
    .matches(/^[a-z0-9_-]+$/i).withMessage('Només lletres, números, "_" i "-"'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 250 }).withMessage('Descripció massa llarga'),
  body('permissions')
    .optional()
    .isArray().withMessage('permissions ha de ser un array')
];

exports.updateRoleValidator = [
  param('id').isMongoId().withMessage('ID invàlid'),
  body('name').optional().trim().isLength({ min: 2, max: 40 }),
  body('description').optional().trim().isLength({ max: 250 }),
  body('permissions').optional().isArray()
];

exports.idParamValidator = [
  param('id').isMongoId().withMessage('ID invàlid')
];

exports.permissionInRoleValidator = [
  param('id').isMongoId().withMessage('ID de rol invàlid'),
  param('permissionId').isMongoId().withMessage('ID de permís invàlid')
];

exports.assignRoleValidator = [
  param('userId').isMongoId().withMessage('ID d\'usuari invàlid'),
  body('roleId').isMongoId().withMessage('roleId invàlid')
];

exports.unassignRoleValidator = [
  param('userId').isMongoId().withMessage('ID d\'usuari invàlid'),
  param('roleId').isMongoId().withMessage('ID de rol invàlid')
];
