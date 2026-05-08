/**
 * routes/roleRoutes.js
 * -----------------------------------------------------
 *   POST   /api/admin/roles                                  -> roles:manage
 *   GET    /api/admin/roles                                  -> roles:read
 *   GET    /api/admin/roles/:id                              -> roles:read
 *   PUT    /api/admin/roles/:id                              -> roles:manage
 *   DELETE /api/admin/roles/:id                              -> roles:manage
 *   POST   /api/admin/roles/:id/permissions                  -> roles:manage
 *   DELETE /api/admin/roles/:id/permissions/:permissionId    -> roles:manage
 * -----------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const audit = require('../middleware/auditMiddleware');
const validate = require('../middleware/validate');

const {
  createRoleValidator,
  updateRoleValidator,
  idParamValidator,
  permissionInRoleValidator
} = require('../middleware/validators/roleValidators');

const {
  createRole,
  getAllRoles,
  getRoleById,
  updateRole,
  deleteRole,
  addPermissionToRole,
  removePermissionFromRole
} = require('../controllers/roleController');

router.use(auth);

router.post(
  '/',
  checkPermission('roles:manage'),
  createRoleValidator,
  validate,
  audit('roles:create', 'role'),
  createRole
);

router.get(
  '/',
  checkPermission('roles:read'),
  audit('roles:read', 'role'),
  getAllRoles
);

router.get(
  '/:id',
  checkPermission('roles:read'),
  idParamValidator,
  validate,
  audit('roles:read', 'role'),
  getRoleById
);

router.put(
  '/:id',
  checkPermission('roles:manage'),
  updateRoleValidator,
  validate,
  audit('roles:update', 'role'),
  updateRole
);

router.delete(
  '/:id',
  checkPermission('roles:manage'),
  idParamValidator,
  validate,
  audit('roles:delete', 'role'),
  deleteRole
);

router.post(
  '/:id/permissions',
  checkPermission('roles:manage'),
  idParamValidator,
  validate,
  audit('roles:add_permission', 'role'),
  addPermissionToRole
);

router.delete(
  '/:id/permissions/:permissionId',
  checkPermission('roles:manage'),
  permissionInRoleValidator,
  validate,
  audit('roles:remove_permission', 'role'),
  removePermissionFromRole
);

module.exports = router;
