/**
 * routes/authRoutes.js
 * -----------------------------------------------------
 * Rutes d'autenticació:
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   GET  /api/auth/me
 *   POST /api/auth/check-permission
 * -----------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const audit = require('../middleware/auditMiddleware');
const {
  registerValidator,
  loginValidator,
  checkPermissionValidator
} = require('../middleware/validators/authValidators');

const {
  register,
  login,
  getMe,
  checkPermission
} = require('../controllers/authController');

router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);

// Rutes que requereixen autenticació
router.get('/me', auth, getMe);
router.post(
  '/check-permission',
  auth,
  checkPermissionValidator,
  validate,
  audit('auth:check-permission'),
  checkPermission
);

module.exports = router;
