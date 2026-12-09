const express = require('express');
const categoriasController = require('../controllers/categoriaController');

const router = express.Router();

let controller = new categoriasController();

// listagem de categorias
router.get('/', controller.listarView);

// cadastrar, alterar e excluir (chamadas pelo fetch)
router.post('/cadastrar', controller.cadastrar);
router.post('/alterar', controller.alterar);
router.post('/excluir', controller.excluir);

module.exports = router;
