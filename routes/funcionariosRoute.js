const express = require('express');
const funcionariosController = require('../controllers/funcionariosController');

const router = express.Router();

let controller = new funcionariosController();

// listagem de funcionários
router.get('/', controller.listarView);

// dados de um funcionário (para o modal de edição)
router.get('/obter/:id', controller.obter);

// cadastrar, alterar e excluir (chamadas pelo fetch)
router.post('/cadastrar', controller.cadastrar);
router.post('/alterar', controller.alterar);
router.post('/excluir', controller.excluir);

module.exports = router;
