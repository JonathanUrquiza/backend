INSERT INTO zonas (numero_zona, nombre, descripcion) VALUES
(1, 'Zona 1', 'Primera zona electoral del distrito'),
(2, 'Zona 2', 'Segunda zona electoral del distrito'),
(3, 'Zona 3', 'Tercera zona electoral del distrito'),
(4, 'Zona 4', 'Cuarta zona electoral del distrito'),
(5, 'Zona 5', 'Quinta zona electoral del distrito'),
(6, 'Zona 6', 'Sexta zona electoral del distrito'),
(7, 'Zona 7', 'Séptima zona electoral del distrito'),
(8, 'Zona 8', 'Octava zona electoral del distrito'),
(9, 'Zona 9', 'Novena zona electoral del distrito'),
(10, 'Zona 10', 'Décima zona electoral del distrito'),
(11, 'Zona 11', 'Undécima zona electoral del distrito'),
(12, 'Zona 12', 'Duodécima zona electoral del distrito'),
(13, 'Zona 13', 'Decimotercera zona electoral del distrito'),
(14, 'Zona 14', 'Decimocuarta zona electoral del distrito'),
(15, 'Zona 15', 'Decimoquinta zona electoral del distrito')
ON CONFLICT(numero_zona) DO NOTHING;
