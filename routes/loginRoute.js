const express = require('express');
const loginController = require('../controllers/loginController');

const router = express.Router();

let controller = new loginController();

// rotas de login do funcionário (área de Gestão)
router.get('/login', controller.loginView);
router.post('/login', controller.login);
router.get('/logout', controller.logout);
router.get('/logout/Cliente', controller.logoutCliente);


module.exports = router;
