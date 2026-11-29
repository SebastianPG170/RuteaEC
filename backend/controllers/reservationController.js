const reservationModel = require('../models/reservationModel');
const { validateReservation } = require('../validators/reservationValidator');

const reservationController = {
  async list(req, res) {
    res.json(await reservationModel.list());
  },

  async create(req, res) {
    const result = validateReservation(req.body);
    if (!result.ok) return res.status(400).json({ error: 'Revisa los campos marcados.', fields: result.errors });
    try {
      await reservationModel.create(result.values);
    } catch (e) {
      // 23503 = la experiencia no existe (llave foranea)
      if (e.code !== '23503') throw e;
      return res.status(400).json({ error: 'Revisa los campos marcados.', fields: { experienceId: 'Esa experiencia no existe.' } });
    }
    res.status(201).json({ ok: true });
  },

  async remove(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Id inválido.' });
    const borrada = await reservationModel.remove(id);
    if (!borrada) return res.status(404).json({ error: 'Reserva no encontrada.' });
    res.status(204).end();
  },
};

module.exports = reservationController;
