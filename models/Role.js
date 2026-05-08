/**
 * models/Role.js
 * -----------------------------------------------------
 * Un rol és una col·lecció de permisos. Els usuaris reben
 * un o més rols, i els seus permisos efectius són la unió
 * dels permisos de tots els seus rols.
 *
 * isSystemRole = true => no es pot eliminar ni renombrar.
 * -----------------------------------------------------
 */

const mongoose = require('mongoose');

const RoleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nom del rol és obligatori'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [2, 'El nom ha de tenir almenys 2 caràcters'],
      maxlength: [40, 'El nom no pot superar els 40 caràcters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: 250,
      default: ''
    },
    permissions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Permission'
      }
    ],
    isSystemRole: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
    toObject: { virtuals: true, versionKey: false }
  }
);

/**
 * Afegeix un permís al rol (sense duplicats).
 * @param {ObjectId|string} permissionId
 */
RoleSchema.methods.addPermission = async function (permissionId) {
  const id = permissionId.toString();
  const exists = this.permissions.some((p) => p.toString() === id);
  if (!exists) {
    this.permissions.push(permissionId);
    await this.save();
  }
  return this;
};

/**
 * Elimina un permís del rol.
 * @param {ObjectId|string} permissionId
 */
RoleSchema.methods.removePermission = async function (permissionId) {
  const id = permissionId.toString();
  this.permissions = this.permissions.filter((p) => p.toString() !== id);
  await this.save();
  return this;
};

/**
 * Comprova si el rol conté un permís pel seu nom (ex: "tasks:create").
 * Requereix que el camp permissions estigui populat.
 * @param {string} permissionName
 * @returns {boolean}
 */
RoleSchema.methods.hasPermission = function (permissionName) {
  if (!Array.isArray(this.permissions)) return false;
  return this.permissions.some((p) => p && p.name === permissionName);
};

module.exports = mongoose.model('Role', RoleSchema);
