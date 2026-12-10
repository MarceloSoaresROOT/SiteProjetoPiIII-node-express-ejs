const express = require('express');
const devolucaoController = require('../controllers/devolucaoController');

const router = express.Router();

let controller = new devolucaoController();

// Efetuar Devolução (funcionário logado: autenticar no server.js)
router.get('/pedido/:id', controller.itensPedido);
router.post('/gravar', controller.gravar);
router.get('/itens/:id', controller.itens);

module.exports = router;
