const express = require("express");
const router = express.Router();

const pessoaController = require("../controllers/pessoaController");

const ctrlPessoa = new pessoaController();

// perfil do cliente (precisa estar logado: autenticarCliente no server.js)
router.get("/", ctrlPessoa.perfil);

// o próprio cliente altera dados, endereço e senha
router.post("/dados", ctrlPessoa.alterarDados);
router.post("/endereco", ctrlPessoa.salvarEndereco);
router.post("/senha", ctrlPessoa.alterarSenha);

module.exports = router;
