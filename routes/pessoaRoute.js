const express = require("express");
const router = express.Router();

const pessoaController = require("../controllers/pessoaController");

const ctrlPessoa = new pessoaController();

// perfil do cliente (precisa estar logado)
router.get("/", ctrlPessoa.perfil);

module.exports = router;
