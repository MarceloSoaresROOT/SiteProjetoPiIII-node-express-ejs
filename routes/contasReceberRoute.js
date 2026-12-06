const express = require('express');
const PagamentoController = require('../controllers/pagamentoController');

const router = express.Router();
let pagamentoController = new PagamentoController();

router.get('/', pagamentoController.listarContas);
router.post('/confirmar', pagamentoController.confirmarRecebimento);

module.exports = router;