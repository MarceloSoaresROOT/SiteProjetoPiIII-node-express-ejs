const express = require('express');
const relatorioController = require('../controllers/relatorioController');

const router = express.Router();

let controller = new relatorioController();

// Relatórios com filtros (os filtros vêm pela URL,
// ex.: /relatorios/descartes?inicio=2026-11-01&fim=...)
router.get('/', controller.paginaInicial);
router.get('/mais-vendidos', controller.maisVendidos);
router.get('/descartes', controller.descartes);
router.get('/promocoes', controller.maisPromocoes);
router.get('/lotes', controller.situacaoLotes);
router.get('/estoque', controller.posicaoEstoque);
router.get('/fornecedores', controller.fornecedores);
router.get('/pessoas', controller.pessoas);
router.get('/faturamento', controller.faturamento);
router.get('/desperdicio', controller.desperdicio);

module.exports = router;
