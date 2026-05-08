/**
 * server.js
 * -----------------------------------------------------
 * Punt d'entrada de l'aplicació.
 * - Carrega variables d'entorn
 * - Connecta a MongoDB
 * - Executa els seeds (permisos i rols del sistema)
 * - Arranca el servidor Express
 * -----------------------------------------------------
 */

require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

const seedPermissions = require('./utils/seedPermissions');
const seedRoles = require('./utils/seedRoles');

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/task-manager-t8';

/**
 * Inicialitza la connexió a la base de dades, fa el seed de permisos/rols
 * i arrenca el servidor HTTP.
 */
const start = async () => {
  try {
    // 1) Connexió a MongoDB
    await mongoose.connect(MONGO_URI);
    console.log(`MongoDB connectat: ${mongoose.connection.host}/${mongoose.connection.name}`);

    // 2) Seed inicial: permisos del sistema -> rols del sistema
    //    L'ordre és important: els rols depenen dels permisos.
    await seedPermissions();
    await seedRoles();

    // 3) Arranca el servidor
    app.listen(PORT, () => {
      console.log(`Servidor escoltant al port ${PORT} (entorn: ${process.env.NODE_ENV || 'development'})`);
    });
  } catch (err) {
    console.error('Error arrencant el servidor:', err);
    process.exit(1);
  }
};

// Captura d'errors no controlats
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});

start();
