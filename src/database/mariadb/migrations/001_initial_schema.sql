CREATE TABLE IF NOT EXISTS zonas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    numero_zona TINYINT UNSIGNED NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_zonas_numero (numero_zona)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS instituciones (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(200) NOT NULL,
    direccion TEXT NOT NULL,
    zona TINYINT UNSIGNED NOT NULL,
    telefono VARCHAR(50) NULL,
    email VARCHAR(254) NULL,
    tipo ENUM('escuela', 'colegio', 'instituto', 'universidad', 'centro_votacion', 'otro') NOT NULL DEFAULT 'centro_votacion',
    activa TINYINT(1) NOT NULL DEFAULT 1,
    capacidad_votantes INT UNSIGNED NULL,
    observaciones TEXT NULL,
    latitud DECIMAL(10, 7) NULL,
    longitud DECIMAL(10, 7) NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_instituciones_nombre (nombre),
    KEY idx_instituciones_zona (zona),
    KEY idx_instituciones_tipo (tipo),
    KEY idx_instituciones_activa (activa),
    CONSTRAINT chk_instituciones_zona CHECK (zona BETWEEN 1 AND 15),
    CONSTRAINT chk_instituciones_capacidad CHECK (capacidad_votantes IS NULL OR capacidad_votantes >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS administradores (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol ENUM('super_admin', 'admin', 'moderador') NOT NULL DEFAULT 'admin',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    ultimo_acceso DATETIME NULL,
    creado_por INT UNSIGNED NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_administradores_email (email),
    KEY idx_administradores_rol_activo (rol, activo),
    CONSTRAINT fk_administradores_creado_por
        FOREIGN KEY (creado_por) REFERENCES administradores(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paises (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(255) NOT NULL,
    bandera VARCHAR(255) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_paises_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS provincias (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pais_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_provincias_pais_nombre (pais_id, nombre),
    KEY idx_provincias_pais (pais_id),
    CONSTRAINT fk_provincias_pais
        FOREIGN KEY (pais_id) REFERENCES paises(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ciudades (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    provincia_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_ciudades_provincia_nombre (provincia_id, nombre),
    KEY idx_ciudades_provincia (provincia_id),
    CONSTRAINT fk_ciudades_provincia
        FOREIGN KEY (provincia_id) REFERENCES provincias(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS comunas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ciudad_id INT UNSIGNED NOT NULL,
    nombre_numerico INT UNSIGNED NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_comunas_ciudad_numero (ciudad_id, nombre_numerico),
    KEY idx_comunas_ciudad (ciudad_id),
    CONSTRAINT fk_comunas_ciudad
        FOREIGN KEY (ciudad_id) REFERENCES ciudades(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS habitantes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    comuna_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    apellido VARCHAR(255) NOT NULL,
    dni VARCHAR(20) NOT NULL,
    edad TINYINT UNSIGNED NULL,
    direccion VARCHAR(255) NULL,
    telefono VARCHAR(20) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_habitantes_dni (dni),
    KEY idx_habitantes_comuna (comuna_id),
    KEY idx_habitantes_apellido_nombre (apellido, nombre),
    CONSTRAINT fk_habitantes_comuna
        FOREIGN KEY (comuna_id) REFERENCES comunas(id) ON DELETE CASCADE,
    CONSTRAINT chk_habitantes_edad CHECK (edad IS NULL OR edad <= 120)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fiscal (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    `cel-num` VARCHAR(50) NULL,
    direccion TEXT NOT NULL,
    zona TINYINT UNSIGNED NOT NULL,
    institucion TEXT NULL,
    institucion_id INT UNSIGNED NULL,
    habitante_id INT UNSIGNED NULL,
    password TEXT NULL,
    `re-password` TEXT NULL,
    tipo ENUM('fiscal', 'fiscal_general', 'fiscal_zona') NOT NULL DEFAULT 'fiscal',
    fiscal_general_asignado INT UNSIGNED NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fiscal_email (email),
    KEY idx_fiscal_zona (zona),
    KEY idx_fiscal_institucion (institucion(191)),
    KEY idx_fiscal_institucion_id (institucion_id),
    KEY idx_fiscal_tipo (tipo),
    KEY idx_fiscal_general_asignado (fiscal_general_asignado),
    CONSTRAINT chk_fiscal_zona CHECK (zona >= 1),
    CONSTRAINT fk_fiscal_institucion
        FOREIGN KEY (institucion_id) REFERENCES instituciones(id) ON DELETE SET NULL,
    CONSTRAINT fk_fiscal_habitante
        FOREIGN KEY (habitante_id) REFERENCES habitantes(id) ON DELETE SET NULL,
    CONSTRAINT fk_fiscal_general
        FOREIGN KEY (fiscal_general_asignado) REFERENCES fiscal(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS zona_instituciones (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    zona_id INT UNSIGNED NOT NULL,
    institucion_id INT UNSIGNED NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_zona_instituciones (zona_id, institucion_id),
    KEY idx_zona_instituciones_institucion (institucion_id),
    CONSTRAINT fk_zona_instituciones_zona
        FOREIGN KEY (zona_id) REFERENCES zonas(id) ON DELETE CASCADE,
    CONSTRAINT fk_zona_instituciones_institucion
        FOREIGN KEY (institucion_id) REFERENCES instituciones(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fiscal_zonas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    fiscal_id INT UNSIGNED NOT NULL,
    zona_id INT UNSIGNED NOT NULL,
    es_responsable_principal TINYINT(1) NOT NULL DEFAULT 0,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_fiscal_zonas (fiscal_id, zona_id),
    KEY idx_fiscal_zonas_zona (zona_id),
    KEY idx_fiscal_zonas_responsable (es_responsable_principal),
    CONSTRAINT fk_fiscal_zonas_fiscal
        FOREIGN KEY (fiscal_id) REFERENCES fiscal(id) ON DELETE CASCADE,
    CONSTRAINT fk_fiscal_zonas_zona
        FOREIGN KEY (zona_id) REFERENCES zonas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    tabla_afectada VARCHAR(100) NOT NULL,
    registro_id INT UNSIGNED NOT NULL,
    accion ENUM('CREATE', 'UPDATE', 'DELETE') NOT NULL,
    datos_anteriores TEXT NULL,
    datos_nuevos TEXT NULL,
    usuario VARCHAR(255) NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    fecha_accion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_activity_logs_registro (tabla_afectada, registro_id),
    KEY idx_activity_logs_fecha (fecha_accion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS presentismo (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    fiscal_id INT UNSIGNED NOT NULL,
    fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    latitud DOUBLE NOT NULL,
    longitud DOUBLE NOT NULL,
    direccion TEXT NULL,
    validado TINYINT(1) NOT NULL DEFAULT 0,
    distancia_metros DOUBLE NULL,
    institucion_asignada VARCHAR(255) NULL,
    direccion_institucion TEXT NULL,
    observaciones TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_presentismo_fiscal_fecha (fiscal_id, fecha_hora),
    CONSTRAINT fk_presentismo_fiscal
        FOREIGN KEY (fiscal_id) REFERENCES fiscal(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sesiones (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    fiscal_id INT UNSIGNED NOT NULL,
    token VARCHAR(512) NOT NULL,
    expira_en DATETIME NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_sesiones_token (token),
    KEY idx_sesiones_fiscal_activa (fiscal_id, activa),
    KEY idx_sesiones_expira_en (expira_en),
    CONSTRAINT fk_sesiones_fiscal
        FOREIGN KEY (fiscal_id) REFERENCES fiscal(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
