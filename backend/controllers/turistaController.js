const experienceModel = require('../models/experienceModel');
const reservationModel = require('../models/reservationModel');
const { validateReservation } = require('../validators/reservationValidator');
const { validatePlan } = require('../validators/planValidator');
const { armarPlanes } = require('../lib/plan');
const coreModel = require('../models/coreModel');
const { validateRango } = require('../validators/rangoValidator');
const { armarRankings } = require('../lib/ranking');

// Lo que puede hacer el usuario turista: ver las experiencias activas y reservar una.
// No puede crear, editar ni borrar nada: eso sigue siendo solo del administrador.
const turistaController = {
  async catalogo(req, res) {
    const todas = await experienceModel.list();
    res.json(todas.filter((e) => e.active));
  },

  async reservar(req, res) {
    const result = validateReservation(req.body);
    if (!result.ok) return res.status(400).json({ error: 'Revisa los campos marcados.', fields: result.errors });
    // Solo se puede reservar una experiencia que exista y este activa
    const experiencia = await experienceModel.find(result.values.experienceId);
    if (!experiencia || !experiencia.active) {
      return res.status(400).json({ error: 'Revisa los campos marcados.', fields: { experienceId: 'Esa experiencia no está disponible.' } });
    }
    // Se guarda quien reservo (el id sale de la sesion, no de lo que mande el navegador)
    await reservationModel.create(result.values, req.session.adminId);
    res.status(201).json({ ok: true });
  },

  // Planificador por tiempo: el turista dice cuanto tiempo tiene y que le gusta,
  // y se le devuelve, por ciudad, el plan que mas tiempo llena. No guarda nada en la base.
  async plan(req, res) {
    const result = validatePlan(req.body);
    if (!result.ok) return res.status(400).json({ error: 'Revisa los campos marcados.', fields: result.errors });
    const { minutos, people, categorias, presupuesto } = result.values;

    // Solo cuentan las experiencias activas y de las categorias que eligio (ninguna elegida = todas)
    const todas = await experienceModel.list();
    const candidatas = todas.filter((e) => e.active && (categorias.length === 0 || categorias.includes(e.category)));

    const planes = armarPlanes(candidatas, { minutos, personas: people, presupuesto });
    res.json({ minutosDisponibles: minutos, personas: people, presupuesto, planes });
  },

  // Ranking por rango de fechas: que experiencias ocuparon mas los turistas y cuales dieron mas provecho.
  // Cuenta solo reservas hechas por turistas (ver coreModel.ranking).
  // Solo devuelve totales por experiencia (nunca quien reservo), asi no se expone ningun dato personal.
  async ranking(req, res) {
    const result = validateRango(req.query);
    if (!result.ok) return res.status(400).json({ error: 'Revisa las fechas.', fields: result.errors });
    const { desde, hasta } = result.values;
    const filas = await coreModel.ranking(desde, hasta);
    res.json({ desde, hasta, ...armarRankings(filas) });
  },

  async misReservas(req, res) {
    res.json(await reservationModel.listByUser(req.session.adminId));
  },
};

module.exports = turistaController;
