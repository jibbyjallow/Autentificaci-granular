/**
 * middleware/validators/taskValidators.js
 * -----------------------------------------------------
 * Validacions per a les rutes de tasques.
 * -----------------------------------------------------
 */

const { body, param } = require('express-validator');

exports.createTaskValidator = [
  body('title').trim().notEmpty().withMessage('El títol és obligatori').isLength({ max: 120 }),
  body('description').optional().isLength({ max: 2000 }),
  body('status').optional().isIn(['pending', 'in_progress', 'completed']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('dueDate').optional().isISO8601().toDate()
];

exports.updateTaskValidator = [
  param('id').isMongoId().withMessage('ID invàlid'),
  body('title').optional().trim().notEmpty().isLength({ max: 120 }),
  body('description').optional().isLength({ max: 2000 }),
  body('status').optional().isIn(['pending', 'in_progress', 'completed']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('dueDate').optional().isISO8601().toDate()
];

exports.idParamValidator = [
  param('id').isMongoId().withMessage('ID invàlid')
];
