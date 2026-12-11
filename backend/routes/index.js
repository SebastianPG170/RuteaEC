const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAdmin, requireTurista } = require('../middleware/auth');
const auth = require('../controllers/authController');
const catalog = require('../controllers/catalogController');
const experiences = require('../controllers/experienceController');
const cities = require('../controllers/cityController');
const reservations = require('../controllers/reservationController');
const core = require('../controllers/coreController');
const turista = require('../controllers/turistaController');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' },
});

router.post('/auth/login', loginLimiter, auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', auth.me);

// Rutas del usuario turista (solo ver el catalogo y reservar)
router.get('/turista/experiencias', requireTurista, turista.catalogo);
router.post('/turista/reservas', requireTurista, turista.reservar);
router.get('/turista/mis-reservas', requireTurista, turista.misReservas);
// Es POST (no GET) porque el navegador manda un cuerpo con horas, personas y categorias.
// No cambia nada en la base: solo calcula y responde.
router.post('/turista/plan', requireTurista, turista.plan);
// GET porque solo lee: las fechas viajan en la URL (?desde=...&hasta=...)
router.get('/turista/ranking', requireTurista, turista.ranking);

// Todo lo de abajo exige sesion de administrador
router.use(requireAdmin);

router.get('/regions', catalog.regions);
router.get('/regions/:regionId/cities', catalog.citiesByRegion);
router.get('/categories', catalog.categories);

router.get('/experiences', experiences.list);
router.get('/experiences/count',experiences.count);
router.get('/experiences/:id', experiences.get);
router.post('/experiences', experiences.create);
router.put('/experiences/:id', experiences.update);
router.delete('/experiences/:id', experiences.remove);


router.get('/cities', cities.list);
router.post('/cities', cities.create);
router.delete('/cities/:id', cities.remove);

router.get('/reservations', reservations.list);
router.post('/reservations', reservations.create);
router.delete('/reservations/:id', reservations.remove);

// Core: compara oferta (experiencias) contra demanda (reservas)
router.get('/core/comparador', core.comparador);
router.get('/core/regiones', core.regiones);
router.get('/core/tendencia', core.tendencia);

// PLANTILLA (comentada). Paso 3 de 4: la RUTA. Cambia "/core/categorias" (la direccion que llamara
// el frontend) y "core.porCategoria" (igual al metodo del controlador). Una ruta fija va ANTES de las
// que tienen :id, si no Express la confunde con un id.
// router.get('/core/categorias', core.porCategoria);

// PLANTILLA DE REPORTE (comentada). Paso 3 de 4: la ruta. Cambia "/core/reporte" y "core.reporte" si renombras.
// router.get('/core/reporte', core.reporte);

module.exports = router;
