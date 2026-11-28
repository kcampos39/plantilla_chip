-- ESTRUCTURA de las TRES tablas del respaldo organos_chip.sql.
-- Para recuperar tambien los datos (47 registros), importa organos_chip.sql.
-- En Render Free con SQLite NO debes ejecutar este archivo.
CREATE DATABASE IF NOT EXISTS `organos_chip` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `organos_chip`;
CREATE TABLE IF NOT EXISTS `investigacion_org` (
  `id órgano` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` text NOT NULL,
  `estudio` text NOT NULL,
  PRIMARY KEY (`id órgano`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS `aplicaciones_medicas` (
  `id aplicación` int(11) NOT NULL AUTO_INCREMENT,
  `id órgano` int(11) NOT NULL,
  `Área de Investigación` text NOT NULL,
  `Objetivo` text NOT NULL,
  PRIMARY KEY (`id aplicación`),
  KEY `idx_id_organo` (`id órgano`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS `estudio_org` (
  `id estudio` int(11) NOT NULL AUTO_INCREMENT,
  `órgano` text NOT NULL,
  `Fecha inicio` date NOT NULL,
  `Fecha fin` date DEFAULT NULL,
  `Categoria` text NOT NULL,
  `Estado` text NOT NULL,
  PRIMARY KEY (`id estudio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
