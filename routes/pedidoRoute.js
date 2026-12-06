const express = require('express');
const pedidoItensController = require('../controllers/pedidoItensController');
const EntregaController = require('../controllers/entregaController');
const PagamentoController = require('../controllers/pagamentoController');
const PedidoController = require('../controllers/pedidoController');

const router = express.Router();

let itensController = new pedidoItensController();
let entregaController = new EntregaController();
let pagamentoController = new PagamentoController();
let controller = new PedidoController()

router.post("/gravar", controller.gravar);
router.post('/cancelar', controller.cancelar);

// lista dos pedidos da pessoa
router.get('/', itensController.listar);

// etapa 2: entrega
router.get('/:id/entrega', entregaController.tela);
router.post('/entrega', entregaController.gravar);

// etapa 3: pagamento
router.get('/:id/pagamento', pagamentoController.tela);
router.post('/pagamento', pagamentoController.gravar);

// itens do pedido (fica por último)
router.get('/:id', itensController.listarItens);

module.exports = router;
