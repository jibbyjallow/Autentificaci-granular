/**
 * controllers/auditController.js
 * -----------------------------------------------------
 * Consulta de registres d'auditoria (només lectura).
 * -----------------------------------------------------
 */

const AuditLog = require('../models/AuditLog');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Construeix el filtre Mongo a partir dels query params.
 */
const buildFilter = (query) => {
  const filter = {};
  if (query.userId) filter.userId = query.userId;
  if (query.action) filter.action = query.action;
  if (query.status) filter.status = query.status;
  if (query.resourceType) filter.resourceType = query.resourceType;

  if (query.startDate || query.endDate) {
    filter.timestamp = {};
    if (query.startDate) filter.timestamp.$gte = new Date(query.startDate);
    if (query.endDate) filter.timestamp.$lte = new Date(query.endDate);
  }
  return filter;
};

/**
 * @route   GET /api/admin/audit-logs
 * @access  Admin (audit:read)
 */
exports.getAuditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
  const skip = (page - 1) * limit;

  const filter = buildFilter(req.query);

  const [logs, count] = await Promise.all([
    AuditLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter)
  ]);

  res.json({
    success: true,
    count,
    page,
    pages: Math.ceil(count / limit),
    data: logs
  });
});

/**
 * @route   GET /api/admin/audit-logs/:id
 * @access  Admin (audit:read)
 */
exports.getAuditLogById = asyncHandler(async (req, res, next) => {
  const log = await AuditLog.findById(req.params.id);
  if (!log) return next(new ErrorResponse('Registre no trobat', 404));
  res.json({ success: true, data: log });
});

/**
 * @route   GET /api/admin/audit-logs/user/:userId
 * @access  Admin (audit:read)
 */
exports.getUserAuditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
  const logs = await AuditLog.getByUser(req.params.userId, limit);
  res.json({ success: true, count: logs.length, data: logs });
});

/**
 * @route   GET /api/admin/audit-logs/stats
 * @access  Admin (audit:read)
 */
exports.getAuditStats = asyncHandler(async (req, res) => {
  const stats = await AuditLog.getStats();
  res.json({ success: true, data: stats });
});
