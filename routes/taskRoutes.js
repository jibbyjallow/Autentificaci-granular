/**
 * routes/taskRoutes.js
 * -----------------------------------------------------
 * Rutes de tasques, totes protegides amb permisos granulars
 * i amb auditoria automàtica.
 *
 *   GET    /api/tasks         -> tasks:read
 *   POST   /api/tasks         -> tasks:create
 *   GET    /api/tasks/:id     -> tasks:read
 *   PUT    /api/tasks/:id     -> tasks:update
 *   DELETE /api/tasks/:id     -> tasks:delete
 * -----------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const audit = require('../middleware/auditMiddleware');
const validate = require('../middleware/validate');

const {
  createTaskValidator,
  updateTaskValidator,
  idParamValidator
} = require('../middleware/validators/taskValidators');

const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask
} = require('../controllers/taskController');

// Totes les rutes de tasques requereixen autenticació
router.use(auth);

router.get(
  '/',
  checkPermission('tasks:read'),
  audit('tasks:read', 'task'),
  getTasks
);

router.post(
  '/',
  checkPermission('tasks:create'),
  createTaskValidator,
  validate,
  audit('tasks:create', 'task'),
  createTask
);

router.get(
  '/:id',
  checkPermission('tasks:read'),
  idParamValidator,
  validate,
  audit('tasks:read', 'task'),
  getTask
);

router.put(
  '/:id',
  checkPermission('tasks:update'),
  updateTaskValidator,
  validate,
  audit('tasks:update', 'task'),
  updateTask
);

router.delete(
  '/:id',
  checkPermission('tasks:delete'),
  idParamValidator,
  validate,
  audit('tasks:delete', 'task'),
  deleteTask
);

module.exports = router;
