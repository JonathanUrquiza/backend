const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Presentismo = sequelize.define('presentismo', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    fiscal_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'fiscal',
            key: 'id'
        }
    },
    fecha_hora: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    latitud: {
        type: DataTypes.DOUBLE,
        allowNull: false
    },
    longitud: {
        type: DataTypes.DOUBLE,
        allowNull: false
    },
    direccion: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    validado: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    distancia_metros: {
        type: DataTypes.DOUBLE,
        allowNull: true
    },
    institucion_asignada: {
        type: DataTypes.STRING,
        allowNull: true
    },
    direccion_institucion: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'presentismo',
    timestamps: false,
    indexes: [
        {
            fields: ['fiscal_id', 'fecha_hora']
        }
    ]
});

module.exports = Presentismo;
