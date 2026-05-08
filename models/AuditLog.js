/**
 * models/AuditLog.js
 * -----------------------------------------------------
 * Registre d'auditoria de totes les accions rellevants
 * (creació, modificació, eliminació, accessos denegats).
 *
 * Aquests registres NO s'haurien d'esborrar mai des de l'API.
 * -----------------------------------------------------
 */

const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    userName: {
      // Desnormalitzem el nom per poder-lo mostrar encara que l'usuari es borri
      type: String,
      default: ''
    },
    action: {
      type: String,
      required: true,
      index: true
      // ex: "tasks:create", "roles:update", "auth:login"
    },
    resource: {
      type: String,
      default: null
      // ID del recurs afectat (com a string)
    },
    resourceType: {
      type: String,
      default: null
      // ex: "task", "user", "role", "permission"
    },
    status: {
      type: String,
      enum: ['success', 'error'],
      required: true,
      index: true
    },
    changes: {
      // Diff: { camp: "valor_antic -> valor_nou" } o objecte arbitrari
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    errorMessage: {
      type: String,
      default: null
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Índex compost per a consultes habituals (usuari + temps)
AuditLogSchema.index({ userId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });

/**
 * Helper per crear un registre d'auditoria de manera segura.
 * Mai llença excepcions: l'auditoria no ha de trencar el flux principal.
 *
 * @param {Object} params
 * @param {ObjectId|string} params.userId
 * @param {string} [params.userName]
 * @param {string} params.action
 * @param {string} [params.resource]
 * @param {string} [params.resourceType]
 * @param {'success'|'error'} params.status
 * @param {Object} [params.changes]
 * @param {string} [params.errorMessage]
 * @param {Object} [params.req]  Request d'Express per extreure ip/UA
 */
AuditLogSchema.statics.log = async function (params = {}) {
  try {
    const {
      userId,
      userName = '',
      action,
      resource = null,
      resourceType = null,
      status,
      changes = null,
      errorMessage = null,
      req = null
    } = params;

    if (!userId || !action || !status) {
      // Sense info mínima no registrem (evitem soroll)
      return null;
    }

    const ipAddress = req
      ? (req.headers && req.headers['x-forwarded-for']) || req.ip || req.connection?.remoteAddress
      : null;
    const userAgent = req && req.headers ? req.headers['user-agent'] : null;

    return await this.create({
      userId,
      userName,
      action,
      resource: resource ? resource.toString() : null,
      resourceType,
      status,
      changes,
      errorMessage,
      ipAddress,
      userAgent
    });
  } catch (err) {
    // No volem que un fallada d'auditoria propagui i trenqui la petició
    console.error('AuditLog.log() error:', err.message);
    return null;
  }
};

/**
 * Obté els últims logs d'un usuari.
 */
AuditLogSchema.statics.getByUser = function (userId, limit = 50, skip = 0) {
  return this.find({ userId })
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit);
};

/**
 * Obté els últims logs d'una acció concreta.
 */
AuditLogSchema.statics.getByAction = function (action, limit = 50, skip = 0) {
  return this.find({ action })
    .sort({ timestamp: -1 })
    .skip(skip)
    .limit(limit);
};

/**
 * Estadístiques globals d'auditoria.
 */
AuditLogSchema.statics.getStats = async function () {
  const totalActions = await this.countDocuments();
  const successCount = await this.countDocuments({ status: 'success' });
  const errorCount = await this.countDocuments({ status: 'error' });
  const successRate = totalActions === 0
    ? 0
    : Math.round((successCount / totalActions) * 1000) / 10;

  const topActions = await this.aggregate([
    { $group: { _id: '$action', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 },
    { $project: { _id: 0, action: '$_id', count: 1 } }
  ]);

  const topUsers = await this.aggregate([
    { $group: { _id: '$userId', userName: { $first: '$userName' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 },
    { $project: { _id: 0, userId: '$_id', userName: 1, count: 1 } }
  ]);

  const recentErrors = await this.aggregate([
    { $match: { status: 'error' } },
    {
      $group: {
        _id: { action: '$action', error: '$errorMessage' },
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 5 },
    {
      $project: {
        _id: 0,
        action: '$_id.action',
        error: '$_id.error',
        count: 1
      }
    }
  ]);

  return {
    totalActions,
    successCount,
    errorCount,
    successRate,
    topActions,
    topUsers,
    recentErrors
  };
};

module.exports = mongoose.model('AuditLog', AuditLogSchema);
