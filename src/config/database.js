// Configuración de Sequelize para SQLite local o MariaDB remoto
const { Sequelize } = require('sequelize');
const fs = require('fs');
// Cargar las variables de entorno desde el archivo .env
require('dotenv').config();
const pc = require('picocolors');

const DATABASE_FILE = process.env.DATABASE_PATH || './elecciones.db';
const useMariaDB = Boolean(process.env.DB_HOST);

let sequelize;

if (useMariaDB) {
    const missingSettings = ['DB_NAME', 'DB_USER']
        .filter((name) => !process.env[name]);

    if (missingSettings.length > 0) {
        throw new Error(`Faltan variables para MariaDB: ${missingSettings.join(', ')}`);
    }

    sequelize = new Sequelize(
        process.env.DB_NAME,
        process.env.DB_USER,
        process.env.DB_PASSWORD || '',
        {
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            dialect: 'mysql',
            logging: process.env.NODE_ENV === 'development' ? console.log : false,
            define: {
                timestamps: false,
                freezeTableName: true
            }
        }
    );
} else {
    sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: DATABASE_FILE,
        logging: process.env.NODE_ENV === 'development' ? console.log : false,
        define: {
            timestamps: false,
            freezeTableName: true
        },
        dialectOptions: {
            options: {
                enableForeignKeyConstraints: true
            }
        }
    });
}

// Función para probar la conexión con Sequelize
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        if (useMariaDB) {
            console.log(pc.green('✅ Conexión a MariaDB exitosa con Sequelize'));
            console.log(pc.cyan(`📊 Base de datos: ${process.env.DB_NAME} (${process.env.DB_HOST})`));
        } else {
            console.log(pc.green('✅ Conexión a SQLite exitosa con Sequelize'));
            console.log(pc.cyan(`📊 Base de datos: ${DATABASE_FILE}`));

            if (fs.existsSync(DATABASE_FILE)) {
                const stats = fs.statSync(DATABASE_FILE);
                console.log(pc.cyan(`📦 Tamaño: ${(stats.size / 1024).toFixed(2)} KB`));
            } else {
                console.log(pc.yellow('📝 Base de datos será creada en la primera ejecución'));
            }
        }
        
        return true;
    } catch (error) {
        const dialect = useMariaDB ? 'MariaDB' : 'SQLite';
        console.error(pc.red(`❌ Error conectando a ${dialect} con Sequelize:`), error.message);
        return false;
    }
};

// Función para sincronizar modelos con la base de datos
const syncDatabase = async (options = {}) => {
    try {
        await sequelize.sync(options);
        console.log(pc.green('✅ Base de datos sincronizada correctamente'));
        return true;
    } catch (error) {
        console.error(pc.red('❌ Error sincronizando base de datos:'), error.message);
        return false;
    }
};

// Función para cerrar conexión
const closeConnection = async () => {
    try {
        await sequelize.close();
        console.log(pc.yellow('🔌 Conexión Sequelize cerrada'));
        return true;
    } catch (error) {
        console.error(pc.red('Error cerrando conexión Sequelize:'), error.message);
        return false;
    }
};

// Inicializar la conexión al cargar el módulo
testConnection();

// Export de instancia de Sequelize y funciones principales
module.exports = {
    sequelize,         // Instancia principal de Sequelize
    Sequelize,         // Constructor de Sequelize para tipos de datos
    testConnection,    // Función para verificar conectividad
    syncDatabase,      // Función para sincronizar modelos
    closeConnection,   // Función para cerrar conexión
    DATABASE_FILE      // Ruta del archivo de base de datos
};