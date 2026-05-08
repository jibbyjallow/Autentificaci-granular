/**
 * controllers/roleController.js
 * -----------------------------------------------------
 * Gestió CRUD de rols. Els rols del sistema (isSystemRole)
 * no es poden eliminar ni renombrar.
 * -----------------------------------------------------
 */

const Role = require('../models/Role');
const Permission = require('../models/Permission');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Validació interna: comprova que tots els ids de permís existeixen.
 * Retorna l'array de Permission populats si tot és correcte.
 */
const ensurePermissionsExist = async (permissionIds = []) => {
  if (!Array.isArray(permissionIds) || permissionIds.length === 0) return [];
  const found = await Permission.find({ _id: { $in: permissionIds } });
  if (found.length !== permissionIds.length) {
    throw new ErrorResponse('Un o més permisos no existeixen', 400);
  }
  return found;
};

/**
 * @route   POST /api/admin/roles
 * @access  Admin (roles:manage)
 */
exports.createRole = asyncHandler(async (req, res, next) => {
  const { name, description = '', permissions = [] } = req.body;

  const exists = await Role.findOne({ name: name.toLowerCase() });
  if (exists) return next(new ErrorResponse('Ja existeix un rol amb aquest nom', 400));

  await ensurePermissionsExist(permissions);

  const role = await Role.create({
    name,
    description,
    permissions,
    isSystemRole: false
  });

  const populated = await role.populate('permissions');

  res.locals.auditResource = role._id;
  res.locals.auditChanges = { created: role.name, permissions: permissions.length };

  res.status(201).json({
    success: true,
    message: 'Rol creat correctament',
    data: populated
  });
});

/**
 * @route   GET /api/admin/roles
 * @access  Admin (roles:read)
 */
exports.getAllRoles = asyncHandler(async (req, res) => {
  const roles = await Role.find().populate('permissions').sort({ name: 1 });
  res.json({ success: true, count: roles.length, data: roles });
});

/**
 * @route   GET /api/admin/roles/:id
 * @access  Admin (roles:read)
 */
exports.getRoleById = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id).populate('permissions');
  if (!role) return next(new ErrorResponse('Rol no trobat', 404));
  res.json({ success: true, data: role });
});

/**
 * @route   PUT /api/admin/roles/:id
 * @access  Admin (roles:manage)
 */
exports.updateRole = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new ErrorResponse('Rol no trobat', 404));

  const before = role.toObject();

  // Si és del sistema, no permetem canviar el nom
  if (req.body.name && req.body.name !== role.name) {
    if (role.isSystemRole) {
      return next(new ErrorResponse('No es pot renombrar un rol del sistema', 403));
    }
    const conflict = await Role.findOne({
      name: req.body.name.toLowerCase(),
      _id: { $ne: role._id }
    });
    if (conflict) return next(new ErrorResponse('Ja existeix un rol amb aquest nom', 400));
    role.name = req.body.name;
  }

  if (req.body.description !== undefined) role.description = req.body.description;

  if (Array.isArray(req.body.permissions)) {
    await ensurePermissionsExist(req.body.permissions);
    role.permissions = req.body.permissions;
  }

  await role.save();
  const populated = await role.populate('permissions');

  res.locals.auditResource = role._id;
  res.locals.auditChanges = {
    name: `${before.name} -> ${role.name}`,
    permissions_count: `${before.permissions.length} -> ${role.permissions.length}`
  };

  res.json({ success: true, message: 'Rol actualitzat', data: populated });
});

/**
 * @route   DELETE /api/admin/roles/:id
 * @access  Admin (roles:manage)
 */
exports.deleteRole = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new ErrorResponse('Rol no trobat', 404));

  if (role.isSystemRole) {
    return next(new ErrorResponse('No es pot eliminar un rol del sistema', 403));
  }

  // Reassignem els usuaris que només tenien aquest rol al rol "user"
  const fallback = await Role.findOne({ name: 'user' });

  const usersWithRole = await User.find({ roles: role._id });
  for (const u of usersWithRole) {
    u.roles = u.roles.filter((r) => r.toString() !== role._id.toString());
    if (u.roles.length === 0 && fallback) u.roles.push(fallback._id);
    await u.save();
  }

  await role.deleteOne();

  res.locals.auditResource = role._id;
  res.locals.auditChanges = {
    deleted: role.name,
    reassigned_users: usersWithRole.length
  };

  res.json({
    success: true,
    message: 'Rol eliminat correctament',
    reassignedUsers: usersWithRole.length
  });
});

/**
 * @route   POST /api/admin/roles/:id/permissions
 * @access  Admin (roles:manage)
 */
exports.addPermissionToRole = asyncHandler(async (req, res, next) => {
  const { permissionId } = req.body;
  if (!permissionId) return next(new ErrorResponse('permissionId obligatori', 400));

  const role = await Role.findById(req.params.id);
  if (!role) return next(new ErrorResponse('Rol no trobat', 404));

  const perm = await Permission.findById(permissionId);
  if (!perm) return next(new ErrorResponse('Permís no trobat', 404));

  await role.addPermission(permissionId);
  const populated = await role.populate('permissions');

  res.locals.auditResource = role._id;
  res.locals.auditChanges = { added_permission: perm.name };

  res.json({ success: true, message: 'Permís afegit al rol', data: populated });
});

/**
 * @route   DELETE /api/admin/roles/:id/permissions/:permissionId
 * @access  Admin (roles:manage)
 */
exports.removePermissionFromRole = asyncHandler(async (req, res, next) => {
  const role = await Role.findById(req.params.id);
  if (!role) return next(new ErrorResponse('Rol no trobat', 404));

  const perm = await Permission.findById(req.params.permissionId);
  if (!perm) return next(new ErrorResponse('Permís no trobat', 404));

  await role.removePermission(req.params.permissionId);
  const populated = await role.populate('permissions');

  res.locals.auditResource = role._id;
  res.locals.auditChanges = { removed_permission: perm.name };

  res.json({ success: true, message: 'Permís eliminat del rol', data: populated });
});
