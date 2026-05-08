/**
 * middleware/auth.js
 * -----------------------------------------------------
 * Middleware d'autenticació via JWT.
 * Llegeix el token del header Authorization: "Bearer <token>",
 * el verifica i carrega l'usuari (amb els seus rols populats)
 * a req.user.
 * -----------------------------------------------------
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');

const auth = asyncHandler(async (req, res, next) => {
  let token;

  // 1) Extreure token del header
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return next(new ErrorResponse('No autoritzat: cal token', 401));
  }

  // 2) Verificar token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return next(new ErrorResponse('Token invàlid o caducat', 401));
  }

  // 3) Carregar usuari amb rols + permisos populats
  const user = await User.findById(decoded.id).populate({
    path: 'roles',
    populate: { path: 'permissions' }
  });

  if (!user) {
    return next(new ErrorResponse('L\'usuari ja no existeix', 401));
  }
  if (!user.isActive) {
    return next(new ErrorResponse('Usuari desactivat', 401));
  }

  req.user = user;
  next();
});

module.exports = auth;
