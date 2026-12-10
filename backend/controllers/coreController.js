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
  // ---------------------------------------------------------------------------------
  // PLANTILLA (comentada). Paso 2 de 4: el METODO del controlador.
  // Cambia solo "porCategoria" (debe llamarse IGUAL que el metodo del modelo, con mayusculas).
  // Si la consulta recibe un dato de la URL (ej. /core/categorias/:id), usa req.params.id y
  // valida que sea un numero entero antes de pasarselo al modelo.
  //
  // async porCategoria(req, res) {
  //   res.json(await coreModel.porCategoria());
  // },
  // ---------------------------------------------------------------------------------
};

module.exports = coreController;
