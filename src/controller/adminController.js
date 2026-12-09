// Controlador de autenticación para administradores
const { Administrador, Fiscal, Institucion } = require('../model/index');
const bcrypt = require('bcrypt');
const XLSX = require('xlsx');
const multer = require('multer');
const path = require('path');

// Mostrar página de login de administrador
const showAdminLogin = (req, res) => {
    res.render("admin/login", {
        view: {
            title: "Login Administrador - Sistema de Fiscalización",
            description: "Acceso exclusivo para administradores del sistema",
            keywords: "admin, administrador, login, autenticación",
            author: "Sistema Monolito",
            year: new Date().getFullYear()
        }
    });
};

// Procesar login de administrador
const processAdminLogin = async (req, res) => {
    const timestamp = new Date().toISOString();
    const { sequelize } = require('../config/database');
    
    try {
        const { email, password } = req.body;

        console.log('\n═══════════════════════════════════════════════════════');
        console.log('🔐 INTENTO DE LOGIN - ADMINISTRADOR');
        console.log('═══════════════════════════════════════════════════════');
        console.log(`⏰ Timestamp: ${timestamp}`);
        console.log(`📧 Email: ${email || 'NO PROPORCIONADO'}`);
        console.log(`🔑 Password: ${password ? '***' + '*'.repeat(password.length - 3) : 'NO PROPORCIONADO'}`);
        console.log(`🌐 IP: ${req.ip || req.connection.remoteAddress}`);
        
        // Verificar estado de conexión a la base de datos
        try {
            await sequelize.authenticate();
            console.log('✅ Estado BD: Conexión activa y funcionando');
        } catch (dbError) {
            console.log('❌ Estado BD: Error de conexión');
            console.log(`   Error: ${dbError.message}`);
            return res.status(503).json({
                success: false,
                message: 'Error de conexión con la base de datos'
            });
        }
        console.log('═══════════════════════════════════════════════════════\n');

        if (!email || !password) {
            console.log('❌ LOGIN FALLIDO - Administrador: Campos incompletos\n');
            return res.status(400).json({
                success: false,
                message: 'Email y contraseña son requeridos'
            });
        }

        // Buscar administrador
        const admin = await Administrador.findOne({
            where: { 
                email: email.trim().toLowerCase(),
                activo: true // Solo administradores activos
            }
        });

        if (!admin) {
            console.log(`❌ LOGIN FALLIDO - Administrador no encontrado: ${email}`);
            console.log(`🔍 Credenciales: INVÁLIDAS (usuario no existe)\n`);
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }

        console.log(`🔍 Usuario encontrado en BD: ${admin.nombre} (ID: ${admin.id})`);
        console.log(`🔍 Verificando credenciales...`);

        // Verificar contraseña hasheada
        const passwordMatch = await bcrypt.compare(password, admin.password);
        if (!passwordMatch) {
            console.log(`❌ LOGIN FALLIDO - Contraseña incorrecta para: ${admin.nombre} (${admin.email})`);
            console.log(`🔍 Credenciales: INVÁLIDAS (contraseña incorrecta)\n`);
            return res.status(401).json({
                success: false,
                message: 'Credenciales incorrectas'
            });
        }

        console.log(`✅ Credenciales: VÁLIDAS`);

        // Actualizar último acceso
        await admin.update({
            ultimo_acceso: new Date()
        });

        // Crear sesión de administrador
        req.session.adminId = admin.id;
        req.session.adminEmail = admin.email;
        req.session.adminNombre = admin.nombre;
        req.session.adminRol = admin.rol;

        // Guardar la sesión antes de enviar la respuesta
        req.session.save((err) => {
            if (err) {
                console.error('❌ Error guardando sesión:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Error al guardar la sesión'
                });
            }

            console.log('✅ LOGIN EXITOSO - ADMINISTRADOR');
            console.log(`👤 Nombre: ${admin.nombre}`);
            console.log(`📧 Email: ${admin.email}`);
            console.log(`🎭 Rol: ${admin.rol}`);
            console.log(`🆔 ID: ${admin.id}`);
            console.log(`💾 Sesión guardada correctamente`);
            console.log(`⏰ Último acceso actualizado: ${new Date().toLocaleString('es-AR')}\n`);

            res.json({
                success: true,
                message: 'Login de administrador exitoso',
                redirect: '/admin/dashboard'
            });
        });

    } catch (error) {
        console.error('═══════════════════════════════════════════════════════');
        console.error('❌ ERROR EN LOGIN DE ADMINISTRADOR');
        console.error('═══════════════════════════════════════════════════════');
        console.error(`⏰ Timestamp: ${timestamp}`);
        console.error(`❌ Error: ${error.message}`);
        console.error(`📚 Stack: ${error.stack}`);
        console.error('═══════════════════════════════════════════════════════\n');
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Mostrar dashboard de administrador
const showAdminDashboard = async (req, res) => {
    try {
        // Obtener estadísticas básicas
        const totalFiscales = await require('../model/index').Fiscal.count();
        const totalAdmins = await Administrador.count({ where: { activo: true } });

        res.render("admin/dashboard", {
            view: {
                title: "Dashboard Administrador - Sistema de Fiscalización",
                description: "Panel de control para administradores",
                keywords: "admin, dashboard, panel, control",
                author: "Sistema Monolito",
                year: new Date().getFullYear()
            },
            admin: {
                id: req.session.adminId,
                nombre: req.session.adminNombre,
                email: req.session.adminEmail,
                rol: req.session.adminRol
            },
            stats: {
                totalFiscales,
                totalAdmins
            }
        });
    } catch (error) {
        console.error('Error en dashboard de administrador:', error);
        res.status(500).render('error', {
            view: {
                title: "Error - Sistema",
                description: "Error interno",
                keywords: "error",
                author: "Sistema Monolito", 
                year: new Date().getFullYear()
            },
            error: "Error al cargar el dashboard"
        });
    }
};

// Logout de administrador
const adminLogout = (req, res) => {
    const adminNombre = req.session.adminNombre;
    
    req.session.destroy((err) => {
        if (err) {
            console.error('Error al cerrar sesión de administrador:', err);
            return res.status(500).json({ 
                success: false, 
                message: 'Error al cerrar sesión' 
            });
        }
        
        console.log(`🚪 Admin logout: ${adminNombre || 'Desconocido'}`);
        res.redirect('/admin/login');
    });
};

// Middleware de autenticación para administradores
const requireAdminAuth = (req, res, next) => {
    if (req.session && req.session.adminId) {
        return next();
    } else {
        return res.redirect('/admin/login');
    }
};

// Middleware de autorización por rol
const requireAdminRole = (roles = []) => {
    return (req, res, next) => {
        if (!req.session.adminId) {
            return res.redirect('/admin/login');
        }
        
        if (roles.length === 0 || roles.includes(req.session.adminRol)) {
            return next();
        } else {
            return res.status(403).render('error', {
                view: {
                    title: "Acceso Denegado",
                    description: "Sin permisos",
                    keywords: "error, permisos",
                    author: "Sistema Monolito",
                    year: new Date().getFullYear()
                },
                error: "No tienes permisos para acceder a esta sección"
            });
        }
    };
};

const renderAdminManagement = async (req, res, options = {}) => {
    const admins = await Administrador.findAll({
        attributes: ['id', 'nombre', 'email', 'rol', 'activo', 'fecha_creacion'],
        order: [['fecha_creacion', 'DESC']]
    });

    return res.status(options.status || 200).render('admin/administradores', {
        view: {
            title: 'Administradores - Sistema de Fiscalización',
            description: 'Gestión de cuentas administrativas',
            keywords: 'administradores, usuarios, seguridad',
            author: 'Sistema Monolito',
            year: new Date().getFullYear()
        },
        admin: {
            nombre: req.session.adminNombre,
            rol: req.session.adminRol
        },
        admins,
        error: options.error || null,
        success: options.success || null,
        formData: options.formData || {}
    });
};

const showAdminManagement = async (req, res) => {
    try {
        return await renderAdminManagement(req, res, {
            success: req.query.created === '1' ? 'Administrador creado correctamente.' : null
        });
    } catch (error) {
        console.error('Error cargando administradores:', error);
        return res.status(500).render('error', {
            view: {
                title: 'Error - Sistema',
                description: 'Error interno',
                keywords: 'error',
                author: 'Sistema Monolito',
                year: new Date().getFullYear()
            },
            error: 'No se pudo cargar la lista de administradores'
        });
    }
};

const processCreateAdmin = async (req, res) => {
    const nombre = typeof req.body.nombre === 'string' ? req.body.nombre.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const rol = typeof req.body.rol === 'string' ? req.body.rol : '';
    const formData = { nombre, email, rol };
    const rolesPermitidos = ['super_admin', 'admin', 'moderador'];

    let validationError = null;
    if (nombre.length < 2 || nombre.length > 100) {
        validationError = 'El nombre debe tener entre 2 y 100 caracteres.';
    } else if (!email) {
        validationError = 'Ingresá un email válido.';
    } else if (!rolesPermitidos.includes(rol)) {
        validationError = 'El rol seleccionado no es válido.';
    } else if (password.length < 12) {
        validationError = 'La contraseña debe tener al menos 12 caracteres.';
    } else if (password !== confirmPassword) {
        validationError = 'Las contraseñas no coinciden.';
    }

    if (validationError) {
        try {
            return await renderAdminManagement(req, res, {
                status: 400,
                error: validationError,
                formData
            });
        } catch (error) {
            console.error('Error mostrando validación de administrador:', error);
            return res.status(500).render('error', {
                view: {
                    title: 'Error - Sistema',
                    description: 'Error interno',
                    keywords: 'error',
                    author: 'Sistema Monolito',
                    year: new Date().getFullYear()
                },
                error: 'No se pudo procesar la solicitud'
            });
        }
    }

    try {
        const existingAdmin = await Administrador.findOne({ where: { email } });
        if (existingAdmin) {
            return await renderAdminManagement(req, res, {
                status: 409,
                error: 'Ya existe un administrador con ese email.',
                formData
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        await Administrador.create({
            nombre,
            email,
            password: hashedPassword,
            rol,
            activo: true,
            creado_por: req.session.adminId
        });

        return res.redirect('/admin/administradores?created=1');
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return await renderAdminManagement(req, res, {
                status: 409,
                error: 'Ya existe un administrador con ese email.',
                formData
            });
        }

        if (error.name === 'SequelizeValidationError') {
            return await renderAdminManagement(req, res, {
                status: 400,
                error: error.errors.map((issue) => issue.message).join(' '),
                formData
            });
        }

        console.error('Error creando administrador:', error);
        return res.status(500).render('error', {
            view: {
                title: 'Error - Sistema',
                description: 'Error interno',
                keywords: 'error',
                author: 'Sistema Monolito',
                year: new Date().getFullYear()
            },
            error: 'No se pudo crear el administrador'
        });
    }
};

const institutionTypes = ['escuela', 'colegio', 'instituto', 'universidad', 'centro_votacion', 'otro'];

const parseInstitutionInput = (body, includeStatus = false) => {
    const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    const readString = (value) => typeof value === 'string' ? value.trim() : '';
    const nombre = readString(source.nombre);
    const direccion = readString(source.direccion);
    const zonaValue = readString(source.zona);
    const zona = Number(zonaValue);
    const tipo = readString(source.tipo);
    const telefono = readString(source.telefono);
    const email = readString(source.email).toLowerCase();
    const capacidadValue = readString(source.capacidad_votantes);
    const capacidadVotantes = capacidadValue === '' ? null : Number(capacidadValue);
    const latitudValue = readString(source.latitud);
    const longitudValue = readString(source.longitud);
    const latitud = latitudValue === '' ? null : Number(latitudValue);
    const longitud = longitudValue === '' ? null : Number(longitudValue);
    const observaciones = readString(source.observaciones);
    const activaValue = includeStatus ? readString(source.activa) : 'true';
    const data = {
        nombre,
        direccion,
        zona,
        tipo,
        telefono: telefono || null,
        email: email || null,
        capacidad_votantes: capacidadVotantes,
        latitud,
        longitud,
        observaciones: observaciones || null,
        activa: activaValue === 'false' ? false : true
    };
    const formData = {
        ...source,
        nombre,
        direccion,
        zona: zonaValue,
        tipo,
        telefono,
        email,
        capacidad_votantes: capacidadValue,
        latitud: latitudValue,
        longitud: longitudValue,
        observaciones,
        activa: activaValue || 'true'
    };

    let validationError = null;
    if (nombre.length < 2 || nombre.length > 200) {
        validationError = 'El nombre debe tener entre 2 y 200 caracteres.';
    } else if (!direccion) {
        validationError = 'La dirección es obligatoria.';
    } else if (!Number.isInteger(zona) || zona < 1 || zona > 15) {
        validationError = 'Seleccioná una zona entre 1 y 15.';
    } else if (!institutionTypes.includes(tipo)) {
        validationError = 'El tipo de institución seleccionado no es válido.';
    } else if (telefono && !/^[\d\-+()\s]+$/.test(telefono)) {
        validationError = 'El teléfono contiene caracteres no permitidos.';
    } else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        validationError = 'Ingresá un email válido.';
    } else if (capacidadVotantes !== null && (!Number.isInteger(capacidadVotantes) || capacidadVotantes < 0)) {
        validationError = 'La capacidad debe ser un entero mayor o igual a cero.';
    } else if ((latitud === null) !== (longitud === null)) {
        validationError = 'Ingresá latitud y longitud juntas, o dejá ambas vacías.';
    } else if (
        latitud !== null &&
        (!Number.isFinite(latitud) || latitud < -90 || latitud > 90 ||
            !Number.isFinite(longitud) || longitud < -180 || longitud > 180)
    ) {
        validationError = 'Las coordenadas deben estar dentro de los rangos geográficos válidos.';
    } else if (includeStatus && !['true', 'false'].includes(activaValue)) {
        validationError = 'El estado de la institución no es válido.';
    }

    return { data, formData, validationError };
};

const getInstitutionFormData = (institution) => ({
    nombre: institution.nombre,
    direccion: institution.direccion,
    zona: String(institution.zona),
    tipo: institution.tipo,
    telefono: institution.telefono || '',
    email: institution.email || '',
    capacidad_votantes: institution.capacidad_votantes ?? '',
    latitud: institution.latitud ?? '',
    longitud: institution.longitud ?? '',
    observaciones: institution.observaciones || '',
    activa: institution.activa ? 'true' : 'false'
});

const renderInstitutionError = (res, status, message) => res.status(status).render('error', {
    view: {
        title: 'Error - Sistema',
        description: 'Error interno',
        keywords: 'error',
        author: 'Sistema Monolito',
        year: new Date().getFullYear()
    },
    error: message
});

const renderInstitutionManagement = async (req, res, options = {}) => {
    const institutions = await Institucion.findAll({
        attributes: [
            'id', 'nombre', 'direccion', 'zona', 'tipo', 'telefono', 'email',
            'activa', 'capacidad_votantes', 'latitud', 'longitud', 'observaciones',
            'fecha_creacion'
        ],
        order: [['nombre', 'ASC']]
    });

    return res.status(options.status || 200).render('admin/instituciones', {
        view: {
            title: 'Instituciones - Sistema de Fiscalización',
            description: 'Gestión de instituciones electorales',
            keywords: 'instituciones, zonas, fiscalización',
            author: 'Sistema Monolito',
            year: new Date().getFullYear()
        },
        admin: {
            nombre: req.session.adminNombre,
            rol: req.session.adminRol
        },
        institutions,
        error: options.error || null,
        success: options.success || null,
        formData: options.formData || { zona: '1', tipo: 'centro_votacion', activa: 'true' },
        editing: options.editing || false,
        institutionId: options.institutionId || null
    });
};

const showInstitutionManagement = async (req, res) => {
    try {
        return await renderInstitutionManagement(req, res, {
            success: req.query.created === '1'
                ? 'Institución creada correctamente.'
                : req.query.updated === '1' ? 'Institución actualizada correctamente.' : null
        });
    } catch (error) {
        console.error('Error cargando instituciones:', error);
        return renderInstitutionError(res, 500, 'No se pudo cargar la lista de instituciones');
    }
};

const processCreateInstitution = async (req, res) => {
    const { data, formData, validationError } = parseInstitutionInput(req.body);
    if (validationError) {
        try {
            return await renderInstitutionManagement(req, res, { status: 400, error: validationError, formData });
        } catch (error) {
            console.error('Error mostrando formulario de institución:', error);
            return renderInstitutionError(res, 500, 'No se pudo procesar la solicitud');
        }
    }

    try {
        const existingInstitution = await Institucion.findOne({ where: { nombre: data.nombre } });
        if (existingInstitution) {
            return await renderInstitutionManagement(req, res, {
                status: 409,
                error: 'Ya existe una institución con ese nombre.',
                formData
            });
        }

        await Institucion.create(data);

        return res.redirect('/admin/instituciones?created=1');
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return renderInstitutionManagement(req, res, {
                status: 409,
                error: 'Ya existe una institución con ese nombre.',
                formData
            });
        }

        if (error.name === 'SequelizeValidationError') {
            return renderInstitutionManagement(req, res, {
                status: 400,
                error: error.errors.map((issue) => issue.message).join(' '),
                formData
            });
        }

        console.error('Error creando institución:', error);
        return renderInstitutionError(res, 500, 'No se pudo crear la institución');
    }
};

const showEditInstitution = async (req, res) => {
    const institutionId = Number(req.params.id);
    if (!Number.isSafeInteger(institutionId) || institutionId < 1) {
        return renderInstitutionError(res, 404, 'No se encontró la institución solicitada');
    }

    try {
        const institution = await Institucion.findByPk(institutionId);
        if (!institution) {
            return renderInstitutionError(res, 404, 'No se encontró la institución solicitada');
        }

        return await renderInstitutionManagement(req, res, {
            editing: true,
            institutionId,
            formData: getInstitutionFormData(institution)
        });
    } catch (error) {
        console.error('Error cargando institución para editar:', error);
        return renderInstitutionError(res, 500, 'No se pudo cargar la institución');
    }
};

const processUpdateInstitution = async (req, res) => {
    const institutionId = Number(req.params.id);
    if (!Number.isSafeInteger(institutionId) || institutionId < 1) {
        return renderInstitutionError(res, 404, 'No se encontró la institución solicitada');
    }

    try {
        const institution = await Institucion.findByPk(institutionId);
        if (!institution) {
            return renderInstitutionError(res, 404, 'No se encontró la institución solicitada');
        }

        const { data, formData, validationError } = parseInstitutionInput(req.body, true);
        const renderFormError = async (status, message) => {
            try {
                return await renderInstitutionManagement(req, res, {
                    status,
                    error: message,
                    editing: true,
                    institutionId,
                    formData
                });
            } catch (error) {
                console.error('Error mostrando edición de institución:', error);
                return renderInstitutionError(res, 500, 'No se pudo procesar la solicitud');
            }
        };

        if (validationError) {
            return renderFormError(400, validationError);
        }

        const duplicate = await Institucion.findOne({ where: { nombre: data.nombre } });
        if (duplicate && duplicate.id !== institutionId) {
            return renderFormError(409, 'Ya existe una institución con ese nombre.');
        }

        await institution.update(data);
        return res.redirect('/admin/instituciones?updated=1');
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            try {
                return await renderInstitutionManagement(req, res, {
                    status: 409,
                    error: 'Ya existe una institución con ese nombre.',
                    editing: true,
                    institutionId,
                    formData: parseInstitutionInput(req.body, true).formData
                });
            } catch (renderError) {
                console.error('Error mostrando edición de institución:', renderError);
                return renderInstitutionError(res, 500, 'No se pudo procesar la solicitud');
            }
        }

        if (error.name === 'SequelizeValidationError') {
            try {
                return await renderInstitutionManagement(req, res, {
                    status: 400,
                    error: error.errors.map((issue) => issue.message).join(' '),
                    editing: true,
                    institutionId,
                    formData: parseInstitutionInput(req.body, true).formData
                });
            } catch (renderError) {
                console.error('Error mostrando edición de institución:', renderError);
                return renderInstitutionError(res, 500, 'No se pudo procesar la solicitud');
            }
        }

        console.error('Error actualizando institución:', error);
        return renderInstitutionError(res, 500, 'No se pudo actualizar la institución');
    }
};

// Mostrar formulario para crear fiscal regular
const showCreateFiscal = (req, res) => {
    res.render("admin/create-fiscal", {
        view: {
            title: "Crear Fiscal Regular - Admin",
            description: "Crear nuevo fiscal regular",
            keywords: "admin, crear, fiscal, regular",
            author: "Sistema Monolito",
            year: new Date().getFullYear()
        },
        admin: {
            nombre: req.session.adminNombre,
            rol: req.session.adminRol
        },
        tipoFiscal: 'fiscal'
    });
};

// Mostrar formulario para crear fiscal general
const showCreateFiscalGeneral = (req, res) => {
    res.render("admin/create-fiscal", {
        view: {
            title: "Crear Fiscal General - Admin",
            description: "Crear nuevo fiscal general",
            keywords: "admin, crear, fiscal, general",
            author: "Sistema Monolito",
            year: new Date().getFullYear()
        },
        admin: {
            nombre: req.session.adminNombre,
            rol: req.session.adminRol
        },
        tipoFiscal: 'fiscal_general'
    });
};

// Mostrar formulario para crear fiscal de zona
const showCreateFiscalZona = (req, res) => {
    res.render("admin/create-fiscal", {
        view: {
            title: "Crear Fiscal de Zona - Admin",
            description: "Crear nuevo fiscal de zona",
            keywords: "admin, crear, fiscal, zona",
            author: "Sistema Monolito",
            year: new Date().getFullYear()
        },
        admin: {
            nombre: req.session.adminNombre,
            rol: req.session.adminRol
        },
        tipoFiscal: 'fiscal_zona'
    });
};

// Buscar fiscal por email (para asignar rol)
const searchFiscal = async (req, res) => {
    try {
        const { email } = req.query;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email es requerido'
            });
        }

        const fiscal = await Fiscal.findOne({
            where: { email: email.trim().toLowerCase() },
            attributes: ['id', 'nombre', 'email', 'tipo', 'zona', 'institucion']
        });

        if (!fiscal) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró ningún fiscal con ese email'
            });
        }

        res.json({
            success: true,
            fiscal: {
                id: fiscal.id,
                nombre: fiscal.nombre,
                email: fiscal.email,
                tipo: fiscal.tipo || 'fiscal',
                zona: fiscal.zona,
                institucion: fiscal.institucion
            }
        });

    } catch (error) {
        console.error('Error al buscar fiscal:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
};

// Asignar rol a fiscal existente
const assignFiscalRole = async (req, res) => {
    try {
        const { fiscalId, nuevoTipo } = req.body;

        if (!fiscalId || !nuevoTipo) {
            return res.status(400).json({
                success: false,
                message: 'ID de fiscal y nuevo tipo son requeridos'
            });
        }

        // Verificar que el tipo sea válido
        if (!['fiscal', 'fiscal_general', 'fiscal_zona'].includes(nuevoTipo)) {
            return res.status(400).json({
                success: false,
                message: 'Tipo de fiscal inválido'
            });
        }

        // Buscar el fiscal
        const fiscal = await Fiscal.findByPk(fiscalId);

        if (!fiscal) {
            return res.status(404).json({
                success: false,
                message: 'Fiscal no encontrado'
            });
        }

        const tipoAnterior = fiscal.tipo || 'fiscal';

        // Actualizar el tipo
        await fiscal.update({ tipo: nuevoTipo });

        console.log(`✅ Admin ${req.session.adminNombre} cambió el rol de ${fiscal.nombre}:`);
        console.log(`   De: ${tipoAnterior} → A: ${nuevoTipo}`);

        res.json({
            success: true,
            message: `Rol actualizado exitosamente. ${fiscal.nombre} ahora es ${nuevoTipo.replace('_', ' ')}`,
            redirect: '/admin/fiscales'
        });

    } catch (error) {
        console.error('Error al asignar rol:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor al asignar el rol'
        });
    }
};

// Procesar creación de nuevo fiscal
const processCreateFiscal = async (req, res) => {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: 'No se recibieron los datos del fiscal'
            });
        }

        const { 
            tipo,
            nombre,
            email,
            password,
            "cel-num": celNum,
            direccion,
            zona,
            institucion
        } = req.body;

        // Validaciones básicas
        if (!tipo || !nombre || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Tipo, nombre, email y contraseña son requeridos'
            });
        }

        // Verificar que el tipo sea válido
        if (!['fiscal', 'fiscal_general', 'fiscal_zona'].includes(tipo)) {
            return res.status(400).json({
                success: false,
                message: 'Tipo de fiscal inválido'
            });
        }

        // Verificar que no exista otro fiscal con el mismo email
        const existingFiscal = await Fiscal.findOne({
            where: { email: email.trim().toLowerCase() }
        });

        if (existingFiscal) {
            return res.status(400).json({
                success: false,
                message: 'Ya existe un fiscal con ese email'
            });
        }

        // Validar zona si se proporciona
        if (zona && (parseInt(zona) < 1 || parseInt(zona) > 15)) {
            return res.status(400).json({
                success: false,
                message: 'La zona debe estar entre 1 y 15'
            });
        }

        // Hash de la contraseña
        const hashedPassword = await bcrypt.hash(password, 10);

        // Crear el fiscal
        const newFiscal = await Fiscal.create({
            nombre: nombre.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword,
            're-password': hashedPassword, // Mantenemos consistencia con el esquema original
            'cel-num': celNum ? celNum.trim() : null,
            direccion: direccion ? direccion.trim() : null,
            zona: zona ? parseInt(zona) : null,
            institucion: institucion ? institucion.trim() : 'Sin Asignar',
            tipo: tipo
        });

        console.log(`✅ Nuevo fiscal creado por admin ${req.session.adminNombre}:`, {
            id: newFiscal.id,
            nombre: newFiscal.nombre,
            tipo: newFiscal.tipo,
            email: newFiscal.email
        });

        res.json({
            success: true,
            message: `${tipo.replace('_', ' ')} creado exitosamente`,
            redirect: '/admin/fiscales'
        });

    } catch (error) {
        console.error('Error al crear fiscal:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor al crear el fiscal'
        });
    }
};

// Configuración de multer para carga de archivos Excel
const excelStorage = multer.memoryStorage();
const excelUpload = multer({
    storage: excelStorage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
            file.mimetype === 'application/vnd.ms-excel' ||
            file.originalname.match(/\.(xlsx|xls)$/)) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls)'));
        }
    },
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB máximo
    }
});

// Mostrar formulario para cargar datos desde Excel
const showExcelUpload = (req, res) => {
    res.render("admin/excel-upload", {
        view: {
            title: "Cargar Fiscales desde Excel - Admin",
            description: "Importar fiscales masivamente desde archivo Excel",
            keywords: "admin, excel, importar, fiscales",
            author: "Sistema Monolito",
            year: new Date().getFullYear()
        },
        admin: {
            nombre: req.session.adminNombre,
            rol: req.session.adminRol
        }
    });
};

// Procesar carga de archivo Excel
const processExcelUpload = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No se seleccionó ningún archivo'
            });
        }

        // Leer el archivo Excel desde memoria
        const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convertir a JSON
        const data = XLSX.utils.sheet_to_json(worksheet);
        
        if (data.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'El archivo Excel está vacío o no tiene datos válidos'
            });
        }

        console.log(`📊 Procesando ${data.length} registros del archivo Excel...`);

        const results = {
            created: 0,
            updated: 0,
            errors: [],
            skipped: 0
        };

        // Procesar cada fila del Excel
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            
            try {
                // Mapear campos del Excel (ajustar según la estructura de tu Excel)
                const fiscalData = {
                    nombre: row.NOMBRE || row.nombre || row.Nombre,
                    email: row.EMAIL || row.email || row.Email,
                    'cel-num': row.CELULAR || row['cel-num'] || row.Celular,
                    direccion: row.DIRECCION || row.direccion || row.Dirección,
                    zona: row.ZONA || row.zona || null,
                    institucion: row.INSTITUCION || row.institucion || row.Institución || 'Sin Asignar',
                    tipo: 'fiscal' // Por defecto fiscal regular
                };

                // Determinar tipo según columnas especiales
                if (row.TIPO || row.tipo) {
                    const tipoValue = (row.TIPO || row.tipo).toString().toLowerCase();
                    if (tipoValue.includes('general') || tipoValue === 'g') {
                        fiscalData.tipo = 'fiscal_general';
                    } else if (tipoValue.includes('zona') || tipoValue === 'z') {
                        fiscalData.tipo = 'fiscal_zona';
                    }
                }

                // Validaciones básicas
                if (!fiscalData.nombre || !fiscalData.email) {
                    results.errors.push(`Fila ${i + 2}: Nombre y email son requeridos`);
                    results.skipped++;
                    continue;
                }

                // Normalizar email
                fiscalData.email = fiscalData.email.toString().toLowerCase().trim();

                // Validar email
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(fiscalData.email)) {
                    results.errors.push(`Fila ${i + 2}: Email inválido (${fiscalData.email})`);
                    results.skipped++;
                    continue;
                }

                // Validar zona si existe
                if (fiscalData.zona) {
                    const zonaNum = parseInt(fiscalData.zona);
                    if (isNaN(zonaNum) || zonaNum < 1 || zonaNum > 15) {
                        results.errors.push(`Fila ${i + 2}: Zona debe estar entre 1 y 15 (${fiscalData.zona})`);
                        results.skipped++;
                        continue;
                    }
                    fiscalData.zona = zonaNum;
                }

                // Verificar si el fiscal ya existe
                const existingFiscal = await Fiscal.findOne({
                    where: { email: fiscalData.email }
                });

                if (existingFiscal) {
                    // Actualizar fiscal existente
                    await existingFiscal.update({
                        nombre: fiscalData.nombre.trim(),
                        'cel-num': fiscalData['cel-num'] ? fiscalData['cel-num'].toString().trim() : existingFiscal['cel-num'],
                        direccion: fiscalData.direccion ? fiscalData.direccion.trim() : existingFiscal.direccion,
                        zona: fiscalData.zona || existingFiscal.zona,
                        institucion: fiscalData.institucion.trim(),
                        tipo: fiscalData.tipo
                    });
                    results.updated++;
                } else {
                    // Crear nuevo fiscal con contraseña por defecto
                    const defaultPassword = 'fiscal123';
                    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
                    
                    await Fiscal.create({
                        nombre: fiscalData.nombre.trim(),
                        email: fiscalData.email,
                        password: hashedPassword,
                        're-password': hashedPassword,
                        'cel-num': fiscalData['cel-num'] ? fiscalData['cel-num'].toString().trim() : null,
                        direccion: fiscalData.direccion ? fiscalData.direccion.trim() : null,
                        zona: fiscalData.zona,
                        institucion: fiscalData.institucion.trim(),
                        tipo: fiscalData.tipo
                    });
                    results.created++;
                }
            } catch (rowError) {
                console.error(`Error en fila ${i + 2}:`, rowError);
                results.errors.push(`Fila ${i + 2}: ${rowError.message}`);
                results.skipped++;
            }
        }

        console.log(`✅ Procesamiento completado:`, results);

        res.json({
            success: true,
            message: `Procesamiento completado: ${results.created} creados, ${results.updated} actualizados, ${results.skipped} omitidos`,
            results: results
        });

    } catch (error) {
        console.error('Error procesando archivo Excel:', error);
        res.status(500).json({
            success: false,
            message: `Error procesando archivo: ${error.message}`
        });
    }
};

// Middleware para carga de Excel
const handleExcelUpload = excelUpload.single('excelFile');

module.exports = {
    showAdminLogin,
    processAdminLogin,
    showAdminDashboard,
    adminLogout,
    requireAdminAuth,
    requireAdminRole,
    showAdminManagement,
    processCreateAdmin,
    showInstitutionManagement,
    processCreateInstitution,
    showEditInstitution,
    processUpdateInstitution,
    showCreateFiscal,
    showCreateFiscalGeneral,
    showCreateFiscalZona,
    searchFiscal,
    assignFiscalRole,
    processCreateFiscal,
    showExcelUpload,
    processExcelUpload,
    handleExcelUpload
};
