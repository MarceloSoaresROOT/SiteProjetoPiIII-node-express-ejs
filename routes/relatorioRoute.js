const express = require('express');
const relatorioController = require('../controllers/relatorioController');

const router = express.Router();

let controller = new relatorioController();

// Relatórios com filtros
router.get('/', controller.paginaInicial);
router.get('/mais-vendidos', controller.maisVendidos);
// perdas: descartes (detalhado) e ranking de desperdício
router.get('/perdas', controller.perdas);
router.get('/descartes', controller.descartes);
router.get('/devolucoes', controller.devolucoes);
router.get('/promocoes', controller.maisPromocoes);
router.get('/lotes', controller.situacaoLotes);
router.get('/estoque', controller.posicaoEstoque);
router.get('/fornecedores', controller.fornecedores);
router.get('/pessoas', controller.pessoas);
router.get('/faturamento', controller.faturamento);
router.get('/desperdicio', controller.desperdicio);   // vai para /perdas

module.exports = router;
