const express = require('express');
const Quitandacontroller = require('../controllers/hortifruticontroller');
const { autenticar } = require('../middlewares/autenticacao');
const pessoaController = require('../controllers/pessoaController');
const loginController = require('../controllers/loginController');

const router = express.Router();
let login = new loginController()
let controller = new Quitandacontroller();
let pessoa = new pessoaController();
// rota pagina inicial (pública)
router.get('/', controller.rotaPrincipal);
// rota gestao de produtos (só funcionário logado)
router.get('/gestao-produtos', autenticar,
    controller.rotagestao_produtos);

router.post('/cadastrar', pessoa.cadastrar)

router.post('/cliente/login', login.loginCliente)


module.exports = router;
