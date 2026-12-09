const { DataTypes, Op } = require('sequelize');
const { sequelize } = require('../config/database');

const Sesion = sequelize.define('sesiones', {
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
    token: {
        type: DataTypes.TEXT,
        allowNull: false,
        unique: true
    },
    expira_en: {
        type: DataTypes.DATE,
        allowNull: false
    },
    activa: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    creada_en: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'sesiones',
    timestamps: false,
    indexes: [
        {
            fields: ['fiscal_id', 'activa']
        },
        {
            fields: ['expira_en']
        }
    ]
});

Sesion.prototype.esValida = function () {
    return this.activa && new Date(this.expira_en) > new Date();
};

Sesion.limpiarExpiradas = async function () {
    const [updatedRows] = await Sesion.update(
        { activa: false },
        {
            where: {
                activa: true,
                expira_en: {
                    [Op.lte]: new Date()
                }
            }
        }
    );

    return updatedRows;
};

module.exports = Sesion;
