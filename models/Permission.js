/**
 * models/Permission.js
 * -----------------------------------------------------
 * Permís granular del sistema.
 * Format del nom: "categoria:accio" (ex: "tasks:create").
 *
 * isSystemPermission = true => no es pot eliminar ni renombrar.
 * -----------------------------------------------------
 */

const mongoose = require('mongoose');

const PermissionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nom del permís és obligatori'],
      unique: true,
      trim: true,
      lowercase: true,
      // Forcem el format "categoria:accio"
      match: [
        /^[a-z_]+:[a-z_]+$/,
        'El nom del permís ha de tenir el format "categoria:accio" (ex: tasks:create)'
      ]
    },
    description: {
      type: String,
      required: [true, 'La descripció és obligatòria'],
      trim: true,
      maxlength: 200
    },
    category: {
      type: String,
      required: [true, 'La categoria és obligatòria'],
      trim: true,
      lowercase: true
    },
    isSystemPermission: {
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

// Índex per fer cerques per categoria ràpides
PermissionSchema.index({ category: 1 });

module.exports = mongoose.model('Permission', PermissionSchema);
