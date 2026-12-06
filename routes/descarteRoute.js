const express = require('express');
const descarteController = require('../controllers/descarteController');

const router = express.Router();

let controller = new descarteController();

// Efetuar Descarte (RF_F10)
router.get('/', controller.descarteView);
router.post('/gravar', controller.gravar);
router.get('/itens/:id', controller.itens);

module.exports = router;
