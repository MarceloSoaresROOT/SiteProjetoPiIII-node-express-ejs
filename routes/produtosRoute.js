const express = require('express');
const produtosController = require('../controllers/produtosController');
const multer = require('multer');
const router = express.Router();
const upload = multer({});
const { autenticar } = require('../middlewares/autenticacao');

let controller = new produtosController();
// rota cadastro de clientes
router.get('/', autenticar, controller.listarView);
router.post("/cadastro", autenticar, upload.single("imagem"), controller.cadastrarProduto);
router.post("/excluir", autenticar, controller.excluirProduto);
router.get("/alterar/:id", autenticar, controller.alterarView);
router.post("/alterar",autenticar, upload.single("imagem"), controller.alterarProduto);
router.get("/obter/:produto", controller.obterProduto);


module.exports = router;
