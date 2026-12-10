const express = require('express');
const compraController = require('../controllers/compraController');

const router = express.Router();

let controller = new compraController();

// Efetuar Compra (RF_F8)
router.get('/', controller.compraView);
router.post('/gravar', controller.gravar);
router.get('/itens/:id', controller.itens);

// enquanto o lote não foi registrado
router.post('/alterar', controller.alterar);
router.post('/excluir', controller.excluir);

// Registrar lote: validade + preço de venda (RF_F6)
router.post('/registrar-lote', controller.registrarLote);

module.exports = router;
