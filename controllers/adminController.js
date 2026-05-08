/**
 * controllers/adminController.js
 * -----------------------------------------------------
 * Operacions d'administració d'usuaris:
 *  - Assignar rol a un usuari
 *  - Eliminar rol d'un usuari
 *  - Consultar permisos efectius d'un usuari
 *  - Llistar usuaris
 * -----------------------------------------------------
 */

const User = require('../models/User');
const Role = require('../models/Role');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   GET /api/admin/users
 * @access  Admin (users:read)
 */
exports.getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find()
    .populate({ path: 'roles', select: 'name description' })
    .sort({ createdAt: -1 });

  res.json({ success: true, count: users.length, data: users });
});

/**
 * @route   POST /api/admin/users/:userId/roles
 * @access  Admin (users:manage)
 * Body: { roleId }
 */
exports.assignRoleToUser = asyncHandler(async (req, res, next) => {
  const { roleId } = req.body;
  const { userId } = req.params;

  const user = await User.findById(userId);
  if (!user) return next(new ErrorResponse('Usuari no trobat', 404));

  const role = await Role.findById(roleId);
  if (!role) return next(new ErrorResponse('El rol no existeix', 404));

  await user.addRole(role._id);

  const populated = await User.findById(user._id).populate({
    path: 'roles',
    populate: { path: 'permissions' }
  });

  res.locals.auditResource = user._id;
  res.locals.auditChanges = { assigned_role: role.name };

  res.json({
    success: true,
    message: 'Rol assignat correctament',
    data: {
      userId: populated._id,
      roles: populated.roles.map((r) => ({
        id: r._id,
        name: r.name,
        permissions: (r.permissions || []).map((p) => p.name)
      }))
    }
  });
});

/**
 * @route   DELETE /api/admin/users/:userId/roles/:roleId
 * @access  Admin (users:manage)
 */
exports.removeRoleFromUser = asyncHandler(async (req, res, next) => {
  const { userId, roleId } = req.params;

  const user = await User.findById(userId);
  if (!user) return next(new ErrorResponse('Usuari no trobat', 404));

  const role = await Role.findById(roleId);
  if (!role) return next(new ErrorResponse('Rol no trobat', 404));

  try {
    await user.removeRole(role._id);
  } catch (err) {
    return next(new ErrorResponse(err.message, 400));
  }

  res.locals.auditResource = user._id;
  res.locals.auditChanges = { removed_role: role.name };

  res.json({ success: true, message: 'Rol eliminat de l\'usuari' });
});

/**
 * @route   GET /api/admin/users/:userId/permissions
 * @access  Admin (users:read)
 */
exports.getUserPermissions = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.userId).populate({
    path: 'roles',
    populate: { path: 'permissions' }
  });
  if (!user) return next(new ErrorResponse('Usuari no trobat', 404));

  const permissions = await user.getEffectivePermissions();

  res.json({
    success: true,
    data: {
      userId: user._id,
      name: user.name,
      email: user.email,
      roles: user.roles.map((r) => ({ id: r._id, name: r.name })),
      permissions
    }
  });
});
