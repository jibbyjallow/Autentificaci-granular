/**
 * utils/seedPermissions.js
 * -----------------------------------------------------
 * Crea/actualitza els permisos del sistema (idempotent).
 * Si un permís ja existeix, només s'actualitza la descripció
 * i es manté isSystemPermission = true.
 * -----------------------------------------------------
 */

const Permission = require('../models/Permission');

const SYSTEM_PERMISSIONS = [
  // --- Tasques ---
  { name: 'tasks:create', description: 'Crear tasques', category: 'tasks' },
  { name: 'tasks:read', description: 'Veure tasques', category: 'tasks' },
  { name: 'tasks:update', description: 'Editar tasques', category: 'tasks' },
  { name: 'tasks:delete', description: 'Eliminar tasques', category: 'tasks' },
  { name: 'tasks:manage', description: 'Gestionar totes les tasques (admin)', category: 'tasks' },

  // --- Usuaris ---
  { name: 'users:read', description: 'Veure llista d\'usuaris', category: 'users' },
  { name: 'users:manage', description: 'Gestionar usuaris (assignar rols, etc.)', category: 'users' },

  // --- Rols ---
  { name: 'roles:read', description: 'Veure rols', category: 'roles' },
  { name: 'roles:manage', description: 'Crear, editar i eliminar rols', category: 'roles' },

  // --- Permisos ---
  { name: 'permissions:read', description: 'Veure permisos', category: 'permissions' },
  { name: 'permissions:manage', description: 'Crear, editar i eliminar permisos', category: 'permissions' },

  // --- Auditoria ---
  { name: 'audit:read', description: 'Consultar registres d\'auditoria', category: 'audit' },

  // --- Reports ---
  { name: 'reports:view', description: 'Veure informes', category: 'reports' },
  { name: 'reports:export', description: 'Exportar informes', category: 'reports' }
];

/**
 * Inicialitza els permisos del sistema.
 * S'ha de cridar un cop la connexió a Mongo estigui activa.
 */
const seedPermissions = async () => {
  let created = 0;
  let updated = 0;

  for (const def of SYSTEM_PERMISSIONS) {
    const existing = await Permission.findOne({ name: def.name });
    if (!existing) {
      await Permission.create({ ...def, isSystemPermission: true });
      created++;
    } else {
      // Mantenim la descripció actualitzada però no tornem a tocar el flag
      let touched = false;
      if (existing.description !== def.description) {
        existing.description = def.description;
        touched = true;
      }
      if (existing.category !== def.category) {
        existing.category = def.category;
        touched = true;
      }
      if (existing.isSystemPermission !== true) {
        existing.isSystemPermission = true;
        touched = true;
      }
      if (touched) {
        await existing.save();
        updated++;
      }
    }
  }

  console.log(`Seed permisos: ${created} creats, ${updated} actualitzats, ${SYSTEM_PERMISSIONS.length} total`);
};

module.exports = seedPermissions;
module.exports.SYSTEM_PERMISSIONS = SYSTEM_PERMISSIONS;
