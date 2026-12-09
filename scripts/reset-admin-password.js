require('dotenv').config();

const bcrypt = require('bcrypt');

if (!process.env.DB_HOST) {
    throw new Error('DB_HOST debe estar configurado para restablecer la clave en MariaDB.');
}

const email = process.argv[2]?.trim().toLowerCase();
const password = process.env.NEW_ADMIN_PASSWORD;

if (!email) {
    throw new Error('Uso: node scripts/reset-admin-password.js <email-superadmin>');
}

if (!password || password.length < 12) {
    throw new Error('NEW_ADMIN_PASSWORD debe contener una contraseña de al menos 12 caracteres.');
}

const { sequelize } = require('../src/config/database');
const Administrador = require('../src/model/Administrador');

async function resetAdminPassword() {
    try {
        if (sequelize.getDialect() !== 'mysql') {
            throw new Error('La conexión configurada no es MariaDB/MySQL.');
        }

        await sequelize.authenticate();
        const passwordHash = await bcrypt.hash(password, 12);
        const [updatedRows] = await Administrador.update(
            { password: passwordHash },
            {
                where: {
                    email,
                    rol: 'super_admin',
                    activo: true
                }
            }
        );

        if (updatedRows !== 1) {
            throw new Error('No se encontró un superadmin activo con ese email.');
        }

        console.log('Contraseña restablecida. Iniciá sesión en /admin/login.');
    } finally {
        await sequelize.close();
    }
}

resetAdminPassword().catch((error) => {
    console.error('No se pudo restablecer la contraseña:', error.message);
    process.exitCode = 1;
});
