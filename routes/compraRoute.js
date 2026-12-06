const express = require('express');
const compraController = require('../controllers/compraController');

const router = express.Router();

let controller = new compraController();

// Efetuar Compra (RF_F8)
router.get('/', controller.compraView);
router.post('/gravar', controller.gravar);
router.get('/itens/:id', controller.itens);

module.exports = router;
