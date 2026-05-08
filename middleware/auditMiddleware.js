/**
 * middleware/auditMiddleware.js
 * -----------------------------------------------------
 * Middleware d'auditoria automàtica.
 *
 * Estratègia:
 * - S'aplica per ruta (no global) i rep dos paràmetres:
 *     action       -> nom de l'acció (ex: "tasks:update")
 *     resourceType -> tipus de recurs ("task", "user", ...)
 * - Quan la resposta es tanca (event 'finish'), llegeix
 *   res.statusCode i res.locals.auditChanges (opcional, omplit
 *   pel controlador) per registrar el log final.
 *
 * Avantatges:
 * - No depèn de "monkey-patching" de res.json/res.send.
 * - El controlador té el control sobre QUÈ es registra com a "changes".
 *
 * Ús:
 *   router.put(
 *     '/:id',
 *     auth,
 *     checkPermission('tasks:update'),
 *     audit('tasks:update', 'task'),
 *     updateTask
 *   );
 *
 * Si el controlador vol incloure el diff, ha de fer:
 *   res.locals.auditChanges = { title: 'old -> new' };
 *   res.locals.auditResource = task._id;
 * -----------------------------------------------------
 */

const AuditLog = require('../models/AuditLog');

const audit = (action, resourceType = null) => {
  return (req, res, next) => {
    // Quan la resposta s'hagi enviat, registrem
    res.on('finish', () => {
      // No registrem si auditoria desactivada
      if (process.env.AUDIT_ENABLED === 'false') return;
      if (!req.user) return; // intents anònims es tracten per separat

      const status = res.statusCode >= 200 && res.statusCode < 400 ? 'success' : 'error';
      const resource =
        res.locals.auditResource ||
        req.params?.id ||
        null;
      const changes = res.locals.auditChanges || null;
      const errorMessage =
        status === 'error' ? res.locals.auditError || `HTTP ${res.statusCode}` : null;

      AuditLog.log({
        userId: req.user._id,
        userName: req.user.name,
        action,
        resource,
        resourceType,
        status,
        changes,
        errorMessage,
        req
      });
    });

    next();
  };
};

/**
 * Helper per calcular un diff senzill abans/després.
 * Retorna un objecte: { camp: "old -> new" } només per als camps que canvien.
 */
audit.diff = (before = {}, after = {}, fields = []) => {
  const result = {};
  const list = fields.length > 0 ? fields : Object.keys({ ...before, ...after });
  for (const f of list) {
    const a = before[f];
    const b = after[f];
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      result[f] = `${a ?? '∅'} -> ${b ?? '∅'}`;
    }
  }
  return Object.keys(result).length > 0 ? result : null;
};

module.exports = audit;
