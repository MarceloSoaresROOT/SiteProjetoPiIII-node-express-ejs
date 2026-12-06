const express = require('express');
const promocaoController = require('../controllers/promocaoController');

const router = express.Router();

let controller = new promocaoController();

// Definir Promoção (RF_F5)
router.get('/', controller.promocaoView);
router.post('/gravar', controller.gravar);
router.post('/encerrar', controller.encerrar);
router.get('/itens/:id', controller.itens);

module.exports = router;
