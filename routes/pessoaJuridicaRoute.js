const express = require('express');
const pessoaJuridicaController = require('../controllers/pessoaJuridicaController');

const router = express.Router();

let controller = new pessoaJuridicaController();

// listagem de fornecedores
router.get('/', controller.listarView);

// dados de um fornecedor (para o modal de edição)
router.get('/obter/:id', controller.obter);

// cadastrar, alterar e excluir (chamadas pelo fetch)
router.post('/cadastrar', controller.cadastrar);
router.post('/alterar', controller.alterar);
router.post('/excluir', controller.excluir);

module.exports = router;
