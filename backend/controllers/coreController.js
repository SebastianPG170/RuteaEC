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
  // ---------------------------------------------------------------------------------
  // PLANTILLA DE REPORTE (comentada). Paso 2 de 4: el controlador.
  // Lee ?desde=2026-11-01&hasta=2026-11-30 de la direccion. Si no vienen, usa todo el rango.
  // Valida el formato de fecha: asi una fecha mal escrita da 400 y no un error 500.
  // Cambia solo "reporte" si lo renombras (debe ser igual que en el modelo y la ruta).
  //
  // async reporte(req, res) {
  //   const FECHA = /^\d{4}-\d{2}-\d{2}$/;
  //   const desde = req.query.desde || '1900-01-01';
  //   const hasta = req.query.hasta || '2999-12-31';
  //   if (!FECHA.test(desde) || !FECHA.test(hasta)) {
  //     return res.status(400).json({ error: 'Las fechas deben tener el formato AAAA-MM-DD.' });
  //   }
  //   res.json(await coreModel.reporte(desde, hasta));
  // },
  // ---------------------------------------------------------------------------------
};

module.exports = coreController;
