const express = require('express');
const clientesController = require('../controllers/clientesController');

const router = express.Router();

let controller = new clientesController();

// listagem de clientes
router.get('/', controller.listarView);

// dados de um cliente (para o modal de edição)
router.get('/obter/:id', controller.obter);

// cadastrar, alterar e excluir (chamadas pelo fetch)
router.post('/cadastrar', controller.cadastrar);
router.post('/alterar', controller.alterar);
router.post('/excluir', controller.excluir);

module.exports = router;
