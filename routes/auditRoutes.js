/**
 * routes/auditRoutes.js
 * -----------------------------------------------------
 *   GET /api/admin/audit-logs                 -> audit:read
 *   GET /api/admin/audit-logs/stats           -> audit:read
 *   GET /api/admin/audit-logs/user/:userId    -> audit:read
 *   GET /api/admin/audit-logs/:id             -> audit:read
 *
 * Nota: l'ordre importa! Les rutes específiques (stats, user/:userId)
 * van abans que /:id per evitar conflictes amb el matching d'Express.
 * -----------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

const {
  getAuditLogs,
  getAuditLogById,
  getUserAuditLogs,
  getAuditStats
} = require('../controllers/auditController');

router.use(auth);
router.use(checkPermission('audit:read'));

router.get('/stats', getAuditStats);
router.get('/user/:userId', getUserAuditLogs);
router.get('/:id', getAuditLogById);
router.get('/', getAuditLogs);

module.exports = router;
