CREATE TABLE IF NOT EXISTS zonas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero_zona INTEGER NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    activa INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS instituciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    direccion TEXT NOT NULL,
    zona INTEGER NOT NULL CHECK (zona BETWEEN 1 AND 15),
    telefono TEXT,
    email TEXT,
    tipo TEXT NOT NULL DEFAULT 'centro_votacion'
        CHECK (tipo IN ('escuela', 'colegio', 'instituto', 'universidad', 'centro_votacion', 'otro')),
    activa INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
    capacidad_votantes INTEGER CHECK (capacidad_votantes IS NULL OR capacidad_votantes >= 0),
    observaciones TEXT,
    latitud REAL,
    longitud REAL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS administradores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    rol TEXT NOT NULL DEFAULT 'admin'
        CHECK (rol IN ('super_admin', 'admin', 'moderador')),
    activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
    ultimo_acceso DATETIME,
    creado_por INTEGER REFERENCES administradores(id) ON DELETE SET NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fiscal (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    "cel-num" TEXT,
    direccion TEXT NOT NULL,
    zona INTEGER NOT NULL CHECK (zona >= 1),
    institucion TEXT,
    institucion_id INTEGER REFERENCES instituciones(id) ON DELETE SET NULL,
    habitante_id INTEGER REFERENCES habitantes(id) ON DELETE SET NULL,
    password TEXT,
    "re-password" TEXT,
    tipo TEXT NOT NULL DEFAULT 'fiscal'
        CHECK (tipo IN ('fiscal', 'fiscal_general', 'fiscal_zona')),
    fiscal_general_asignado INTEGER REFERENCES fiscal(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS zona_instituciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    zona_id INTEGER NOT NULL REFERENCES zonas(id) ON DELETE CASCADE,
    institucion_id INTEGER NOT NULL REFERENCES instituciones(id) ON DELETE CASCADE,
    activa INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
    fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (zona_id, institucion_id)
);

CREATE TABLE IF NOT EXISTS fiscal_zonas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fiscal_id INTEGER NOT NULL REFERENCES fiscal(id) ON DELETE CASCADE,
    zona_id INTEGER NOT NULL REFERENCES zonas(id) ON DELETE CASCADE,
    es_responsable_principal INTEGER NOT NULL DEFAULT 0
        CHECK (es_responsable_principal IN (0, 1)),
    activa INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
    fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (fiscal_id, zona_id)
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tabla_afectada TEXT NOT NULL,
    registro_id INTEGER NOT NULL,
    accion TEXT NOT NULL CHECK (accion IN ('CREATE', 'UPDATE', 'DELETE')),
    datos_anteriores TEXT,
    datos_nuevos TEXT,
    usuario TEXT,
    ip_address TEXT,
    user_agent TEXT,
    fecha_accion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS presentismo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fiscal_id INTEGER NOT NULL REFERENCES fiscal(id) ON DELETE CASCADE,
    fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    latitud REAL NOT NULL,
    longitud REAL NOT NULL,
    direccion TEXT,
    validado INTEGER NOT NULL DEFAULT 0 CHECK (validado IN (0, 1)),
    distancia_metros REAL,
    institucion_asignada TEXT,
    direccion_institucion TEXT,
    observaciones TEXT
);

CREATE TABLE IF NOT EXISTS sesiones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fiscal_id INTEGER NOT NULL REFERENCES fiscal(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expira_en DATETIME NOT NULL,
    activa INTEGER NOT NULL DEFAULT 1 CHECK (activa IN (0, 1)),
    creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS paises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    bandera TEXT
);

CREATE TABLE IF NOT EXISTS provincias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pais_id INTEGER NOT NULL REFERENCES paises(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    UNIQUE (pais_id, nombre)
);

CREATE TABLE IF NOT EXISTS ciudades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provincia_id INTEGER NOT NULL REFERENCES provincias(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    UNIQUE (provincia_id, nombre)
);

CREATE TABLE IF NOT EXISTS comunas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ciudad_id INTEGER NOT NULL REFERENCES ciudades(id) ON DELETE CASCADE,
    nombre_numerico INTEGER NOT NULL CHECK (nombre_numerico >= 1),
    UNIQUE (ciudad_id, nombre_numerico)
);

CREATE TABLE IF NOT EXISTS habitantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    comuna_id INTEGER NOT NULL REFERENCES comunas(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    apellido TEXT NOT NULL,
    dni TEXT NOT NULL UNIQUE,
    edad INTEGER CHECK (edad IS NULL OR edad BETWEEN 0 AND 120),
    direccion TEXT,
    telefono TEXT
);

CREATE INDEX IF NOT EXISTS idx_instituciones_zona ON instituciones(zona);
CREATE INDEX IF NOT EXISTS idx_instituciones_tipo ON instituciones(tipo);
CREATE INDEX IF NOT EXISTS idx_instituciones_activa ON instituciones(activa);
CREATE INDEX IF NOT EXISTS idx_fiscal_zona ON fiscal(zona);
CREATE INDEX IF NOT EXISTS idx_fiscal_institucion ON fiscal(institucion);
CREATE INDEX IF NOT EXISTS idx_fiscal_institucion_id ON fiscal(institucion_id);
CREATE INDEX IF NOT EXISTS idx_fiscal_tipo ON fiscal(tipo);
CREATE INDEX IF NOT EXISTS idx_fiscal_general_asignado ON fiscal(fiscal_general_asignado);
CREATE INDEX IF NOT EXISTS idx_admin_rol_activo ON administradores(rol, activo);
CREATE INDEX IF NOT EXISTS idx_zona_instituciones_zona ON zona_instituciones(zona_id);
CREATE INDEX IF NOT EXISTS idx_zona_instituciones_institucion ON zona_instituciones(institucion_id);
CREATE INDEX IF NOT EXISTS idx_fiscal_zonas_fiscal ON fiscal_zonas(fiscal_id);
CREATE INDEX IF NOT EXISTS idx_fiscal_zonas_zona ON fiscal_zonas(zona_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_registro ON activity_logs(tabla_afectada, registro_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_fecha ON activity_logs(fecha_accion);
CREATE INDEX IF NOT EXISTS idx_presentismo_fiscal_fecha ON presentismo(fiscal_id, fecha_hora);
CREATE INDEX IF NOT EXISTS idx_sesiones_fiscal_activa ON sesiones(fiscal_id, activa);
CREATE INDEX IF NOT EXISTS idx_sesiones_expira_en ON sesiones(expira_en);
CREATE INDEX IF NOT EXISTS idx_provincias_pais ON provincias(pais_id);
CREATE INDEX IF NOT EXISTS idx_ciudades_provincia ON ciudades(provincia_id);
CREATE INDEX IF NOT EXISTS idx_comunas_ciudad ON comunas(ciudad_id);
CREATE INDEX IF NOT EXISTS idx_habitantes_comuna ON habitantes(comuna_id);
CREATE INDEX IF NOT EXISTS idx_habitantes_apellido_nombre ON habitantes(apellido, nombre);
