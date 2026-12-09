// Modelos básicos
const Fiscal = require('./Fiscal');
const Administrador = require('./Administrador');
const Institucion = require('./Institucion');
const Zona = require('./Zona');
const Presentismo = require('./Presentismo');
const Sesion = require('./Sesion');
const FiscalGeneral = Fiscal.scope('general');

// Definir relaciones
const defineAssociations = () => {
    // Un fiscal pertenece a una institución
    Fiscal.belongsTo(Institucion, {
        foreignKey: 'institucion_id',
        as: 'institucionData'
    });
    
    // Una institución tiene muchos fiscales
    Institucion.hasMany(Fiscal, {
        foreignKey: 'institucion_id',
        as: 'fiscales'
    });

    Fiscal.belongsTo(Institucion, {
        foreignKey: 'institucion_id',
        as: 'institucionInfo'
    });

    Fiscal.belongsTo(Zona, {
        foreignKey: 'zona',
        targetKey: 'numero_zona',
        as: 'zonaInfo',
        constraints: false
    });

    Institucion.belongsTo(Zona, {
        foreignKey: 'zona',
        targetKey: 'numero_zona',
        as: 'zonaInfo',
        constraints: false
    });

    Zona.hasMany(Fiscal, {
        foreignKey: 'zona',
        sourceKey: 'numero_zona',
        as: 'fiscales',
        constraints: false
    });

    Zona.hasMany(Institucion, {
        foreignKey: 'zona',
        sourceKey: 'numero_zona',
        as: 'instituciones',
        constraints: false
    });
    
    // Relación de fiscal general asignado (self-referencing)
    Fiscal.belongsTo(Fiscal, {
        foreignKey: 'fiscal_general_asignado',
        as: 'fiscalGeneral'
    });
    
    Fiscal.hasMany(Fiscal, {
        foreignKey: 'fiscal_general_asignado',
        as: 'fiscalesAsignados'
    });

    Fiscal.hasMany(Presentismo, {
        foreignKey: 'fiscal_id',
        as: 'registrosPresentismo'
    });

    Presentismo.belongsTo(Fiscal, {
        foreignKey: 'fiscal_id',
        as: 'fiscal'
    });

    Fiscal.hasMany(Sesion, {
        foreignKey: 'fiscal_id',
        as: 'sesiones'
    });

    Sesion.belongsTo(Fiscal, {
        foreignKey: 'fiscal_id',
        as: 'fiscal'
    });
};

// Ejecutar definición de relaciones
defineAssociations();

// Exportar modelos
module.exports = {
    Fiscal,
    FiscalGeneral,
    Administrador,
    Institucion,
    Zona,
    Presentismo,
    Sesion
};