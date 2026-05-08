/**
 * utils/seedAdmin.js
 * -----------------------------------------------------
 * Script opcional per crear un usuari administrador inicial
 * a partir de variables d'entorn:
 *   ADMIN_EMAIL=admin@local.test
 *   ADMIN_PASSWORD=admin1234
 *   ADMIN_NAME=Admin
 *
 * Executar amb: node utils/seedAdmin.js
 * -----------------------------------------------------
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');

const run = async () => {
  const email = process.env.ADMIN_EMAIL || 'admin@local.test';
  const password = process.env.ADMIN_PASSWORD || 'admin1234';
  const name = process.env.ADMIN_NAME || 'Admin';

  await mongoose.connect(process.env.MONGO_URI);

  const adminRole = await Role.findOne({ name: 'admin' });
  if (!adminRole) {
    console.error('Cal executar primer els seeds de permisos i rols');
    process.exit(1);
  }

  let user = await User.findOne({ email });
  if (user) {
    if (!user.roles.some((r) => r.toString() === adminRole._id.toString())) {
      user.roles.push(adminRole._id);
    }
    user.role = 'admin';
    await user.save();
    console.log(`Usuari ${email} ja existia: rol "admin" garantit.`);
  } else {
    user = await User.create({
      name,
      email,
      password,
      role: 'admin',
      roles: [adminRole._id]
    });
    console.log(`Admin creat: ${email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
