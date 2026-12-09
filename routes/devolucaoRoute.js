const express = require('express');
const devolucaoController = require('../controllers/devolucaoController');

const router = express.Router();

let controller = new devolucaoController();

// Efetuar Devolução (cliente, a partir de "Meus pedidos")
router.get('/:id', controller.tela);
router.post('/gravar', controller.gravar);

module.exports = router;
