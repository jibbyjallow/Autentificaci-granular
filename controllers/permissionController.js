/**
 * controllers/permissionController.js
 * -----------------------------------------------------
 * Gestió CRUD de permisos. Permisos del sistema (isSystemPermission)
 * no poden ser eliminats ni renombrats.
 * -----------------------------------------------------
 */

const Permission = require('../models/Permission');
const Role = require('../models/Role');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/admin/permissions
 * @access  Admin (permissions:manage)
 */
exports.createPermission = asyncHandler(async (req, res, next) => {
  const { name, description, category } = req.body;

  const exists = await Permission.findOne({ name: name.toLowerCase() });
  if (exists) {
    return next(new ErrorResponse('Ja existeix un permís amb aquest nom', 400));
  }

  const permission = await Permission.create({
    name,
    description,
    category,
    isSystemPermission: false
  });

  res.locals.auditResource = permission._id;
  res.locals.auditChanges = { created: permission.name };

  res.status(201).json({
    success: true,
    message: 'Permís creat correctament',
    data: permission
  });
});

/**
 * @route   GET /api/admin/permissions
 * @access  Admin (permissions:read)
 */
exports.getAllPermissions = asyncHandler(async (req, res) => {
  const permissions = await Permission.find().sort({ category: 1, name: 1 });

  // Agrupació opcional per categoria
  const grouped = permissions.reduce((acc, p) => {
    acc[p.category] = acc[p.category] || [];
    acc[p.category].push(p);
    return acc;
  }, {});

  res.json({
    success: true,
    count: permissions.length,
    data: permissions,
    grouped
  });
});

/**
 * @route   GET /api/admin/permissions/categories
 * @access  Admin (permissions:read)
 */
exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Permission.distinct('category');
  res.json({ success: true, count: categories.length, data: categories.sort() });
});

/**
 * @route   GET /api/admin/permissions/:id
 * @access  Admin (permissions:read)
 */
exports.getPermissionById = asyncHandler(async (req, res, next) => {
  const permission = await Permission.findById(req.params.id);
  if (!permission) return next(new ErrorResponse('Permís no trobat', 404));
  res.json({ success: true, data: permission });
});

/**
 * @route   PUT /api/admin/permissions/:id
 * @access  Admin (permissions:manage)
 * Només es pot canviar la descripció (els permisos del sistema són immutables
 * pel que fa al nom; aquí permetem només editar la descripció a tothom).
 */
exports.updatePermission = asyncHandler(async (req, res, next) => {
  const permission = await Permission.findById(req.params.id);
  if (!permission) return next(new ErrorResponse('Permís no trobat', 404));

  const before = permission.toObject();

  if (req.body.description !== undefined) permission.description = req.body.description;
  // No permetem canviar el nom d'un permís del sistema
  if (req.body.name && !permission.isSystemPermission) {
    const conflict = await Permission.findOne({
      name: req.body.name.toLowerCase(),
      _id: { $ne: permission._id }
    });
    if (conflict) return next(new ErrorResponse('Ja existeix un permís amb aquest nom', 400));
    permission.name = req.body.name;
  }
  if (req.body.category && !permission.isSystemPermission) {
    permission.category = req.body.category;
  }

  await permission.save();

  res.locals.auditResource = permission._id;
  res.locals.auditChanges = {
    description: `${before.description} -> ${permission.description}`
  };

  res.json({ success: true, message: 'Permís actualitzat', data: permission });
});

/**
 * @route   DELETE /api/admin/permissions/:id
 * @access  Admin (permissions:manage)
 */
exports.deletePermission = asyncHandler(async (req, res, next) => {
  const permission = await Permission.findById(req.params.id);
  if (!permission) return next(new ErrorResponse('Permís no trobat', 404));

  if (permission.isSystemPermission) {
    return next(new ErrorResponse('No es pot eliminar un permís del sistema', 403));
  }

  // Eliminem el permís de tots els rols que el continguin
  await Role.updateMany(
    { permissions: permission._id },
    { $pull: { permissions: permission._id } }
  );

  await permission.deleteOne();

  res.locals.auditResource = permission._id;
  res.locals.auditChanges = { deleted: permission.name };

  res.json({ success: true, message: 'Permís eliminat correctament' });
});
