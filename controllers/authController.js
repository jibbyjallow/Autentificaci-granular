/**
 * controllers/authController.js
 * -----------------------------------------------------
 * Registre, login, perfil i comprovació de permisos.
 * -----------------------------------------------------
 */

const User = require('../models/User');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');
const AuditLog = require('../models/AuditLog');

/**
 * @route   POST /api/auth/register
 * @desc    Registre. Assigna rol per defecte "user".
 * @access  Public
 */
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body;

  // Comprovem si ja existeix
  const existing = await User.findOne({ email });
  if (existing) {
    return next(new ErrorResponse('Ja existeix un usuari amb aquest email', 400));
  }

  // Cerquem el rol "user" del sistema (creat pel seed)
  const defaultRole = await Role.findOne({ name: 'user' });

  const user = await User.create({
    name,
    email,
    password,
    role: 'user',
    roles: defaultRole ? [defaultRole._id] : []
  });

  // Auditoria
  await AuditLog.log({
    userId: user._id,
    userName: user.name,
    action: 'auth:register',
    resource: user._id.toString(),
    resourceType: 'user',
    status: 'success',
    req
  });

  const token = user.getSignedJwtToken();

  res.status(201).json({
    success: true,
    message: 'Usuari registrat correctament',
    token,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

/**
 * @route   POST /api/auth/login
 * @desc    Login. Retorna token, rols i permisos efectius.
 * @access  Public
 */
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email })
    .select('+password')
    .populate({ path: 'roles', populate: { path: 'permissions' } });

  if (!user || !(await user.matchPassword(password))) {
    // Registre d'intent de login fallit (sense userId conegut, només si l'email existeix)
    if (user) {
      await AuditLog.log({
        userId: user._id,
        userName: user.name,
        action: 'auth:login',
        status: 'error',
        errorMessage: 'Bad credentials',
        req
      });
    }
    return next(new ErrorResponse('Credencials invàlides', 401));
  }

  if (!user.isActive) {
    return next(new ErrorResponse('Usuari desactivat', 401));
  }

  const permissions = await user.getEffectivePermissions();
  const token = user.getSignedJwtToken();

  await AuditLog.log({
    userId: user._id,
    userName: user.name,
    action: 'auth:login',
    status: 'success',
    req
  });

  res.json({
    success: true,
    token,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      roles: user.roles.map((r) => ({ id: r._id, name: r.name })),
      permissions
    }
  });
});

/**
 * @route   GET /api/auth/me
 * @desc    Perfil de l'usuari autenticat amb rols i permisos.
 * @access  Private
 */
exports.getMe = asyncHandler(async (req, res) => {
  const permissions = await req.user.getEffectivePermissions();
  res.json({
    success: true,
    data: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      roles: (req.user.roles || []).map((r) => ({
        id: r._id,
        name: r.name,
        description: r.description
      })),
      permissions
    }
  });
});

/**
 * @route   POST /api/auth/check-permission
 * @desc    Comprova si l'usuari autenticat té un permís.
 * @access  Private
 */
exports.checkPermission = asyncHandler(async (req, res, next) => {
  const { permission } = req.body;

  // Verifiquem que el permís existeixi
  const permDoc = await Permission.findOne({ name: permission });
  if (!permDoc) {
    return next(new ErrorResponse('El permís especificat no existeix', 400));
  }

  const has = await req.user.hasPermission(permission);

  res.status(has ? 200 : 403).json({
    success: has,
    hasPermission: has,
    message: has
      ? 'Tens permís per fer aquesta acció'
      : 'No tens permís per fer aquesta acció'
  });
});
