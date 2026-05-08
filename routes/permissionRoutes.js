/**
 * routes/permissionRoutes.js
 * -----------------------------------------------------
 *   POST   /api/admin/permissions               -> permissions:manage
 *   GET    /api/admin/permissions               -> permissions:read
 *   GET    /api/admin/permissions/categories    -> permissions:read
 *   GET    /api/admin/permissions/:id           -> permissions:read
 *   PUT    /api/admin/permissions/:id           -> permissions:manage
 *   DELETE /api/admin/permissions/:id           -> permissions:manage
 * -----------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const audit = require('../middleware/auditMiddleware');
const validate = require('../middleware/validate');

const {
  createPermissionValidator,
  updatePermissionValidator,
  idParamValidator
} = require('../middleware/validators/permissionValidators');

const {
  createPermission,
  getAllPermissions,
  getCategories,
  getPermissionById,
  updatePermission,
  deletePermission
} = require('../controllers/permissionController');

router.use(auth);

router.post(
  '/',
  checkPermission('permissions:manage'),
  createPermissionValidator,
  validate,
  audit('permissions:create', 'permission'),
  createPermission
);

router.get(
  '/',
  checkPermission('permissions:read'),
  audit('permissions:read', 'permission'),
  getAllPermissions
);

router.get(
  '/categories',
  checkPermission('permissions:read'),
  audit('permissions:read', 'permission'),
  getCategories
);

router.get(
  '/:id',
  checkPermission('permissions:read'),
  idParamValidator,
  validate,
  audit('permissions:read', 'permission'),
  getPermissionById
);

router.put(
  '/:id',
  checkPermission('permissions:manage'),
  updatePermissionValidator,
  validate,
  audit('permissions:update', 'permission'),
  updatePermission
);

router.delete(
  '/:id',
  checkPermission('permissions:manage'),
  idParamValidator,
  validate,
  audit('permissions:delete', 'permission'),
  deletePermission
);

module.exports = router;
