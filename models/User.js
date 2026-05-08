/**
 * models/User.js
 * -----------------------------------------------------
 * Usuari del sistema.
 * - Conté un array de rols (no permisos directes).
 * - Els permisos efectius s'obtenen unint els permisos de tots els rols.
 * - Manté el camp legacy `role` per a compatibilitat amb middlewares antics
 *   ("admin"/"user"), però l'autorització real es fa via permisos.
 * -----------------------------------------------------
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nom és obligatori'],
      trim: true,
      maxlength: 60
    },
    email: {
      type: String,
      required: [true, 'L\'email és obligatori'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[\w.+-]+@[\w-]+\.[\w.-]+$/, 'Email invàlid']
    },
    password: {
      type: String,
      required: [true, 'La contrasenya és obligatòria'],
      minlength: [6, 'La contrasenya ha de tenir com a mínim 6 caràcters'],
      select: false
    },
    // Camp legacy: simple "admin" o "user" (es manté com a fallback ràpid)
    role: {
      type: String,
      enum: ['admin', 'user'],
      default: 'user'
    },
    // Sistema RBAC complet: array de rols
    roles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Role'
      }
    ],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (doc, ret) => {
        delete ret.password;
        return ret;
      }
    },
    toObject: { virtuals: true, versionKey: false }
  }
);

/* ---------- Hooks ---------- */

// Hash de contrasenya abans de guardar
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10));
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/* ---------- Mètodes d'instància ---------- */

/**
 * Compara una contrasenya en clar amb la hash guardada.
 */
UserSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

/**
 * Genera un JWT amb l'id de l'usuari.
 */
UserSchema.methods.getSignedJwtToken = function () {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

/**
 * Afegeix un rol a l'usuari (sense duplicats).
 */
UserSchema.methods.addRole = async function (roleId) {
  const id = roleId.toString();
  const exists = this.roles.some((r) => r.toString() === id);
  if (!exists) {
    this.roles.push(roleId);
    await this.save();
  }
  return this;
};

/**
 * Elimina un rol de l'usuari.
 * Llença error si això deixaria l'usuari sense cap rol.
 */
UserSchema.methods.removeRole = async function (roleId) {
  const id = roleId.toString();
  const next = this.roles.filter((r) => r.toString() !== id);
  if (next.length === 0) {
    throw new Error('Un usuari ha de tenir almenys un rol');
  }
  this.roles = next;
  await this.save();
  return this;
};

/**
 * Obté els permisos efectius (unió dels permisos de tots els rols).
 * Retorna un array de noms de permís, ex: ["tasks:read", "tasks:create"].
 */
UserSchema.methods.getEffectivePermissions = async function () {
  // Carreguem rols i els seus permisos
  const Role = mongoose.model('Role');
  const roles = await Role.find({ _id: { $in: this.roles } }).populate('permissions');

  const set = new Set();
  for (const role of roles) {
    for (const perm of role.permissions || []) {
      if (perm && perm.name) set.add(perm.name);
    }
  }
  return Array.from(set);
};

/**
 * Comprova si l'usuari té un permís concret.
 */
UserSchema.methods.hasPermission = async function (permissionName) {
  // Atall: si té rol legacy "admin", té tots els permisos.
  if (this.role === 'admin') return true;

  const perms = await this.getEffectivePermissions();
  return perms.includes(permissionName);
};

module.exports = mongoose.model('User', UserSchema);
