/**
 * app.js
 * -----------------------------------------------------
 * Configuració d'Express:
 *  1) Middleware globals (helmet, cors, json, morgan, rate-limit)
 *  2) Health check
 *  3) Rutes públiques d'auth
 *  4) Rutes protegides (auth via JWT a cada router)
 *  5) Middleware central de gestió d'errors
 *
 * El servidor s'arrenca a server.js (que connecta Mongo i fa seed).
 * -----------------------------------------------------
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const errorHandler = require('./middleware/errorHandler');

// Routers
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const permissionRoutes = require('./routes/permissionRoutes');
const roleRoutes = require('./routes/roleRoutes');
const auditRoutes = require('./routes/auditRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

/* ---------- Middleware globals ---------- */

// Confiar en el primer proxy (per obtenir IP real darrere de balancer)
app.set('trust proxy', 1);

// Capçaleres de seguretat
app.use(helmet());

// CORS (per defecte permissiu — restringir en producció)
app.use(cors());

// Parsing de JSON
app.use(express.json({ limit: '1mb' }));

// Logger de peticions
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Rate limiter global (protecció bàsica contra abús)
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Massa peticions. Torna-ho a provar més tard.' }
});
app.use('/api/', globalLimiter);

// Rate limiter més estricte per a login (anti força bruta)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Massa intents de login. Espera uns minuts.' }
});

/* ---------- Health check ---------- */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'task-manager-api',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

/* ---------- Rutes ---------- */

// Login amb límit més estricte
app.use('/api/auth/login', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Rutes administratives
app.use('/api/admin/permissions', permissionRoutes);
app.use('/api/admin/roles', roleRoutes);
app.use('/api/admin/audit-logs', auditRoutes);
app.use('/api/admin', adminRoutes); // /users, /users/:userId/roles, ...

/* ---------- 404 ---------- */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Ruta no trobada: ${req.method} ${req.originalUrl}`
  });
});

/* ---------- Gestió d'errors centralitzada ---------- */
app.use(errorHandler);

module.exports = app;
