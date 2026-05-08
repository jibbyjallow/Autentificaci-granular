/**
 * middleware/roleCheck.js
 * -----------------------------------------------------
 * Compatibilitat enrere amb rutes que encara comprovaven
 * el rol simple ("admin"/"user").
 *
 * Internament delega al sistema de permisos: si l'usuari té
 * rol "admin" passa; en cas contrari, comprova que tingui
 * com a mínim un dels rols (per nom) demanats.
 *
 * Ús:
 *   router.get('/', auth, roleCheck('admin'), handler)
 * -----------------------------------------------------
 */

const ErrorResponse = require('../utils/errorResponse');

const roleCheck = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return next(new ErrorResponse('No autoritzat', 401));

    // Admin "legacy" sempre passa
    if (req.user.role === 'admin') return next();

    // Comprovem noms de rols populats
    const userRoleNames = (req.user.roles || []).map((r) => r.name);
    const ok = allowedRoles.some((r) => userRoleNames.includes(r));

    if (!ok) {
      return next(new ErrorResponse('No tens el rol necessari per accedir', 403));
    }
    next();
  };
};

module.exports = roleCheck;
