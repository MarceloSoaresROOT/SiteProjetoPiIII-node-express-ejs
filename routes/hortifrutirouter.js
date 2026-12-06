const express = require('express');
const Quitandacontroller = require('../controllers/hortifruticontroller');
const autenticar = require('../middlewares/autenticacao');

const router = express.Router();

let controller = new Quitandacontroller();

// rota pagina inicial (pública)
router.get('/', controller.rotaPrincipal);
// rota gestao de produtos (só funcionário logado)
router.get('/gestao-produtos', autenticar,
    controller.rotagestao_produtos);
module.exports = router;
