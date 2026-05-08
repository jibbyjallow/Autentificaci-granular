/**
 * routes/adminRoutes.js
 * -----------------------------------------------------
 * Rutes d'administració d'usuaris:
 *   GET    /api/admin/users                                 -> users:read
 *   POST   /api/admin/users/:userId/roles                   -> users:manage
 *   DELETE /api/admin/users/:userId/roles/:roleId           -> users:manage
 *   GET    /api/admin/users/:userId/permissions             -> users:read
 * -----------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const audit = require('../middleware/auditMiddleware');
const validate = require('../middleware/validate');

const {
  assignRoleValidator,
  unassignRoleValidator
} = require('../middleware/validators/roleValidators');

const {
  getAllUsers,
  assignRoleToUser,
  removeRoleFromUser,
  getUserPermissions
} = require('../controllers/adminController');

router.use(auth);

router.get(
  '/users',
  checkPermission('users:read'),
  audit('users:read', 'user'),
  getAllUsers
);

router.post(
  '/users/:userId/roles',
  checkPermission('users:manage'),
  assignRoleValidator,
  validate,
  audit('users:assign_role', 'user'),
  assignRoleToUser
);

router.delete(
  '/users/:userId/roles/:roleId',
  checkPermission('users:manage'),
  unassignRoleValidator,
  validate,
  audit('users:remove_role', 'user'),
  removeRoleFromUser
);

router.get(
  '/users/:userId/permissions',
  checkPermission('users:read'),
  audit('users:read', 'user'),
  getUserPermissions
);

module.exports = router;
