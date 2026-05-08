/**
 * utils/seedRoles.js
 * -----------------------------------------------------
 * Crea/actualitza els rols del sistema (idempotent).
 *
 * Important: aquest seed ha de córrer DESPRÉS de seedPermissions,
 * ja que mapeja els noms de permís a ObjectIds.
 *
 * - admin  : tots els permisos              (isSystemRole = true)
 * - user   : permisos bàsics de tasques     (isSystemRole = true)
 * - viewer : només lectura de tasques       (isSystemRole = false)
 * - editor : CRUD complet de tasques        (isSystemRole = false)
 * -----------------------------------------------------
 */

const Permission = require('../models/Permission');
const Role = require('../models/Role');

const ROLE_DEFINITIONS = [
  {
    name: 'admin',
    description: 'Administrador amb tots els permisos',
    isSystemRole: true,
    permissions: '*' // marcador especial: tots els permisos
  },
  {
    name: 'user',
    description: 'Usuari estàndard: pot gestionar les seves pròpies tasques',
    isSystemRole: true,
    permissions: ['tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete']
  },
  {
    name: 'viewer',
    description: 'Només lectura de tasques',
    isSystemRole: false,
    permissions: ['tasks:read']
  },
  {
    name: 'editor',
    description: 'Editor: CRUD complet de tasques',
    isSystemRole: false,
    permissions: ['tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete']
  }
];

const seedRoles = async () => {
  // Carreguem tots els permisos a memòria per fer la traducció nom -> id
  const allPermissions = await Permission.find({});
  const byName = new Map(allPermissions.map((p) => [p.name, p]));
  const allIds = allPermissions.map((p) => p._id);

  let created = 0;
  let updated = 0;

  for (const def of ROLE_DEFINITIONS) {
    let permissionIds;
    if (def.permissions === '*') {
      permissionIds = allIds;
    } else {
      permissionIds = def.permissions
        .map((n) => byName.get(n)?._id)
        .filter(Boolean);
    }

    const existing = await Role.findOne({ name: def.name });
    if (!existing) {
      await Role.create({
        name: def.name,
        description: def.description,
        permissions: permissionIds,
        isSystemRole: def.isSystemRole
      });
      created++;
    } else {
      let touched = false;

      // Per als rols del sistema, sempre re-sincronitzem permisos i flag
      if (def.isSystemRole) {
        const before = new Set(existing.permissions.map((p) => p.toString()));
        const after = new Set(permissionIds.map((p) => p.toString()));
        const same = before.size === after.size && [...before].every((id) => after.has(id));
        if (!same) {
          existing.permissions = permissionIds;
          touched = true;
        }
        if (existing.isSystemRole !== true) {
          existing.isSystemRole = true;
          touched = true;
        }
      }

      if (existing.description !== def.description && def.isSystemRole) {
        existing.description = def.description;
        touched = true;
      }

      if (touched) {
        await existing.save();
        updated++;
      }
    }
  }

  console.log(`Seed rols: ${created} creats, ${updated} actualitzats, ${ROLE_DEFINITIONS.length} total`);
};

module.exports = seedRoles;
module.exports.ROLE_DEFINITIONS = ROLE_DEFINITIONS;
