/**
 * controllers/taskController.js
 * -----------------------------------------------------
 * CRUD de tasques. Totes les rutes estan protegides amb
 * permisos a la capa de routing (tasks:create/read/update/delete).
 *
 * Política de propietat:
 * - Els admins (rol "admin" o permís "tasks:manage") poden veure/editar
 *   qualsevol tasca.
 * - Els usuaris regulars només poden veure/editar les seves pròpies tasques.
 * -----------------------------------------------------
 */

const Task = require('../models/Task');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../utils/asyncHandler');
const audit = require('../middleware/auditMiddleware');

/**
 * Comprova si l'usuari pot veure totes les tasques.
 */
const canSeeAll = (user) => {
  if (user.role === 'admin') return true;
  return (user.roles || []).some((r) =>
    (r.permissions || []).some((p) => p.name === 'tasks:manage')
  );
};

/**
 * @route   GET /api/tasks
 * @access  tasks:read
 */
exports.getTasks = asyncHandler(async (req, res) => {
  const filter = canSeeAll(req.user) ? {} : { owner: req.user._id };
  const tasks = await Task.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: tasks.length, data: tasks });
});

/**
 * @route   GET /api/tasks/:id
 * @access  tasks:read
 */
exports.getTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new ErrorResponse('Tasca no trobada', 404));

  if (!canSeeAll(req.user) && task.owner.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('No tens permís sobre aquesta tasca', 403));
  }

  res.json({ success: true, data: task });
});

/**
 * @route   POST /api/tasks
 * @access  tasks:create
 */
exports.createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({
    title: req.body.title,
    description: req.body.description,
    status: req.body.status,
    priority: req.body.priority,
    dueDate: req.body.dueDate,
    owner: req.user._id
  });

  res.locals.auditResource = task._id;
  res.locals.auditChanges = { created: task.title };

  res.status(201).json({ success: true, message: 'Tasca creada', data: task });
});

/**
 * @route   PUT /api/tasks/:id
 * @access  tasks:update
 */
exports.updateTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new ErrorResponse('Tasca no trobada', 404));

  if (!canSeeAll(req.user) && task.owner.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('No tens permís sobre aquesta tasca', 403));
  }

  const before = task.toObject();

  const updatable = ['title', 'description', 'status', 'priority', 'dueDate'];
  for (const f of updatable) {
    if (req.body[f] !== undefined) task[f] = req.body[f];
  }
  await task.save();

  res.locals.auditResource = task._id;
  res.locals.auditChanges = audit.diff(before, task.toObject(), updatable);

  res.json({ success: true, message: 'Tasca actualitzada', data: task });
});

/**
 * @route   DELETE /api/tasks/:id
 * @access  tasks:delete
 */
exports.deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new ErrorResponse('Tasca no trobada', 404));

  if (!canSeeAll(req.user) && task.owner.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse('No tens permís sobre aquesta tasca', 403));
  }

  await task.deleteOne();

  res.locals.auditResource = task._id;
  res.locals.auditChanges = { deleted: task.title };

  res.json({ success: true, message: 'Tasca eliminada' });
});
