-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 28-11-2026 a las 04:41:33
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `organos_chip`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `aplicaciones_medicas`
--

CREATE TABLE `aplicaciones_medicas` (
  `id aplicación` int(11) NOT NULL,
  `id órgano` int(11) NOT NULL,
  `Área de Investigación` text NOT NULL,
  `Objetivo` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;

--
-- Volcado de datos para la tabla `aplicaciones_medicas`
--

INSERT INTO `aplicaciones_medicas` (`id aplicación`, `id órgano`, `Área de Investigación`, `Objetivo`) VALUES
(1, 1, 'Enfermedades respiratorias', 'Analizar respuestas inflamatorias pulmonares'),
(2, 2, 'Cardiología', 'Evaluar efectos tóxicos de medicamentos sobre el corazón'),
(3, 3, 'Farmacología', 'Estudiar el metabolismo de medicamentos'),
(4, 4, 'Neurología', 'Investigar la respuesta neuronal a sustancias químicas'),
(5, 5, 'Nefrología', 'Evaluar efectos de sustancias sobre el tejido renal'),
(6, 6, 'Gastroenterología', 'Analizar procesos de absorción intestinal'),
(7, 7, 'Dermatología', 'Estudiar irritación y toxicidad cutánea'),
(8, 8, 'Ingeniería de tejidos', 'Investigar procesos de regeneración ósea'),
(9, 9, 'Endocrinología', 'Estudiar respuestas de células pancreáticas'),
(10, 10, 'Oftalmología', 'Evaluar efectos de tratamientos en tejidos oculares');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `estudio_org`
--

CREATE TABLE `estudio_org` (
  `id estudio` int(11) NOT NULL,
  `órgano` text NOT NULL,
  `Fecha inicio` date NOT NULL,
  `Fecha fin` date DEFAULT NULL,
  `Categoria` text NOT NULL,
  `Estado` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;

--
-- Volcado de datos para la tabla `estudio_org`
--

INSERT INTO `estudio_org` (`id estudio`, `órgano`, `Fecha inicio`, `Fecha fin`, `Categoria`, `Estado`) VALUES
(1, 'Pulmón', '2026-01-10', '2026-03-15', 'Toxicología', 'Finalizado'),
(2, 'Corazón', '2026-01-24', '2026-04-19', 'Fisiología', 'Finalizado'),
(3, 'Hígado', '2026-02-07', '2026-05-22', 'Desarrollo de medicamentos', 'Finalizado'),
(4, 'Cerebro', '2026-02-18', '2026-06-18', 'Enfermedades', 'Finalizado'),
(5, 'Riñón', '2026-03-03', '2026-05-18', 'Toxicología', 'Finalizado'),
(6, 'Intestino', '2026-03-21', '2026-06-12', 'Fisiología', 'Finalizado'),
(7, 'Piel', '2026-04-08', '2026-06-25', 'Toxicología', 'Finalizado'),
(8, 'Hueso', '2026-04-25', NULL, 'Enfermedades', 'En curso'),
(9, 'Páncreas', '2026-05-06', NULL, 'Fisiología', 'En curso'),
(10, 'Ojo', '2026-05-16', '2026-08-24', 'Desarrollo de medicamentos', 'Finalizado'),
(11, 'Lengua', '2026-06-03', '2026-08-05', 'Toxicología', 'Finalizado'),
(12, 'Estómago', '2026-06-22', NULL, 'Enfermedades', 'En curso'),
(13, 'Pulmón', '2026-07-05', '2026-10-06', 'Enfermedades', 'Finalizado'),
(14, 'Corazón', '2026-07-14', NULL, 'Desarrollo de medicamentos', 'En curso'),
(15, 'Hígado', '2026-07-30', '2026-10-30', 'Toxicología', 'Finalizado'),
(16, 'Cerebro', '2026-08-09', NULL, 'Fisiología', 'En curso'),
(17, 'Riñón', '2026-08-27', NULL, 'Desarrollo de medicamentos', 'En curso'),
(18, 'Intestino', '2026-09-11', NULL, 'Enfermedades', 'En curso'),
(19, 'Piel', '2026-09-19', NULL, 'Desarrollo de medicamentos', 'En curso'),
(20, 'Pulmón', '2026-09-29', '2026-11-10', 'Fisiología', 'Finalizado'),
(21, 'Hígado', '2026-10-07', NULL, 'Enfermedades', 'En curso'),
(22, 'Corazón', '2026-10-17', NULL, 'Toxicología', 'En curso'),
(23, 'Cerebro', '2026-11-05', NULL, 'Desarrollo de medicamentos', 'En curso'),
(24, 'Páncreas', '2026-11-12', NULL, 'Toxicología', 'En curso'),
(25, 'Pulmón', '2026-11-17', NULL, 'Fisiología', 'En curso'),
(27, 'Ojo', '2026-11-17', NULL, 'Fisiología', 'En curso');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `investigacion_org`
--

CREATE TABLE `investigacion_org` (
  `id órgano` int(11) NOT NULL,
  `nombre` text NOT NULL,
  `estudio` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish2_ci;

--
-- Volcado de datos para la tabla `investigacion_org`
--

INSERT INTO `investigacion_org` (`id órgano`, `nombre`, `estudio`) VALUES
(1, 'Pulmón', 'Simular aspectos de la barrera pulmonar y el intercambio gaseoso'),
(2, 'Corazón', 'Estudiar contracciones y actividad del tejido cardíaco'),
(3, 'Hígado', 'Investigar el metabolismo y la toxicidad de sustancias'),
(4, 'Cerebro', 'Estudiar tejidos neuronales y la barrera hematoencefálica'),
(5, 'Riñón', 'Investigar procesos de filtración y transporte renal'),
(6, 'Intestino', 'Simular aspectos de la absorción intestinal'),
(7, 'Piel', 'Estudiar la barrera cutánea y sus respuestas a sustancias'),
(8, 'Hueso', 'Investigar el comportamiento y la regeneración del tejido óseo'),
(9, 'Páncreas', 'Estudiar funciones de las células pancreáticas'),
(10, 'Ojo', 'Investigar tejidos oculares y sus respuestas a tratamientos'),
(11, 'Lengua', 'Evaluar la respuesta del tejido lingual ante sustancias irritantes y su toxicidad celular.');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `aplicaciones_medicas`
--
ALTER TABLE `aplicaciones_medicas`
  ADD PRIMARY KEY (`id aplicación`),
  ADD KEY `id órgano` (`id órgano`);

--
-- Indices de la tabla `estudio_org`
--
ALTER TABLE `estudio_org`
  ADD PRIMARY KEY (`id estudio`);

--
-- Indices de la tabla `investigacion_org`
--
ALTER TABLE `investigacion_org`
  ADD PRIMARY KEY (`id órgano`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `aplicaciones_medicas`
--
ALTER TABLE `aplicaciones_medicas`
  MODIFY `id aplicación` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT de la tabla `estudio_org`
--
ALTER TABLE `estudio_org`
  MODIFY `id estudio` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT de la tabla `investigacion_org`
--
ALTER TABLE `investigacion_org`
  MODIFY `id órgano` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=123;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
