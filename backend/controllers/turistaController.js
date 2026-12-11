const experienceModel = require('../models/experienceModel');
const reservationModel = require('../models/reservationModel');
const { validateReservation } = require('../validators/reservationValidator');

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
    await reservationModel.create(result.values);
    res.status(201).json({ ok: true });
  },
};

module.exports = turistaController;
