const coreModel = require('../models/coreModel');

const coreController = {
  // Devuelve los datos crudos; el navegador los ordena segun el criterio elegido
  async comparador(req, res) {
    res.json(await coreModel.comparador());
  },

  // Oferta contra demanda agrupada por region
  async regiones(req, res) {
    res.json(await coreModel.regiones());
  },

  // Cambio de la demanda: ultimos 30 dias contra los 30 anteriores
  async tendencia(req, res) {
    res.json(await coreModel.tendencia());
  },
};

module.exports = coreController;
