/**
 * middleware/checkPermission.js
 * -----------------------------------------------------
 * Middleware que verifica si l'usuari autenticat té un permís
 * específic. Si NO el té, registra el intent denegat a
 * l'AuditLog i retorna 403.
 *
 * Ús:
 *   router.delete('/:id', auth, checkPermission('tasks:delete'), handler)
 *
 * Suport per a múltiples permisos (qualsevol):
 *   checkPermission(['tasks:delete', 'tasks:manage'])
 * -----------------------------------------------------
 */

const AuditLog = require('../models/AuditLog');
const ErrorResponse = require('../utils/errorResponse');

const checkPermission = (required) => {
  // Normalitza a array
  const requiredList = Array.isArray(required) ? required : [required];

  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next(new ErrorResponse('No autoritzat', 401));
      }

      // L'admin "legacy" passa per qualsevol permís
      if (req.user.role === 'admin') {
        return next();
      }

      // Construïm la llista de permisos efectius a partir dels rols ja populats
      const effective = new Set();
      for (const role of req.user.roles || []) {
        for (const perm of role.permissions || []) {
          if (perm && perm.name) effective.add(perm.name);
        }
      }

      const ok = requiredList.some((p) => effective.has(p));
      if (ok) {
        // Guardem el permís usat per si l'auditoria el vol referenciar
        req.permission = requiredList.find((p) => effective.has(p));
        return next();
      }

      // Sense permís: registrem l'intent denegat
      await AuditLog.log({
        userId: req.user._id,
        userName: req.user.name,
        action: requiredList[0],
        resource: req.params?.id || null,
        resourceType: null,
        status: 'error',
        errorMessage: 'Permission denied',
        req
      });

      return next(
        new ErrorResponse(
          'No tens permís per fer aquesta acció',
          403,
          { permission: requiredList[0] }
        )
      );
    } catch (err) {
      next(err);
    }
  };
};

module.exports = checkPermission;
