
const categoriaModel = require("../models/categoriaModel");
const MarcaModel = require("../models/marcasModel");
const ProdutoModel = require("../models/produtoModel");
const fs = require("fs");

class ProdutoController {

    async obterProduto(req, res) {
        let produtoId = req.params.produto;

        let produto = new ProdutoModel();
        produto = await produto.buscarProduto(produtoId);

        res.send({ produto: produto })
    }

    async listarView(req, res) {
        let prod = new ProdutoModel();
        let lista = await prod.listar();
        let listaMarcas = [];
        let listaCategorias = [];

        let marca = new MarcaModel();
        listaMarcas = await marca.listarMarcas();

        let categoria = new categoriaModel();
        listaCategorias = await categoria.listarCategorias();

        res.render('produtos/cadastro-produto', { lista: lista, listaMarcas: listaMarcas, listaCategorias: listaCategorias });
    }

    async excluirProduto(req, res) {
        var ok = true;
        if (req.body.id != "") {
            let produto = new ProdutoModel();
            ok = await produto.deletar(req.body.id);
        }
        else {
            ok = false;
        }

        res.send({ ok: ok });
    }
    // Preço e estoque NÃO vêm da tela
    async cadastrarProduto(req, res) {
        let ok = false;
        let msg = "";

        try {
            if (req.body.nome != undefined && req.body.nome.trim() != "" &&
                req.body.id_marca != "" && req.body.id_marca != "0" &&
                req.body.ativo != "" &&
                req.body.id_categoria != "" && req.body.id_categoria != "0") {

                let imagem = null;
                if (req.file != null) {
                    imagem = req.file.buffer;
                }

                let produto = new ProdutoModel(
                    0,
                    req.body.nome.trim(),
                    req.body.descricao || "",
                    0,
                    imagem,
                    req.body.ativo,
                    0,
                    req.body.id_marca,
                    req.body.id_categoria,
                );

                ok = await produto.cadastrar();
            } else {
                msg = "Preencha todos os campos obrigatórios.";
            }
        } catch (e) {
            console.log(e);
            msg = "Erro ao cadastrar produto.";
        }

        res.send({ ok: ok, msg: msg });
    }

    async alterarView(req, res) {
        let produto = new ProdutoModel();
        let marca = new MarcaModel();

        let categoria = new categoriaModel();
        if (req.params.id != undefined && req.params.id != "") {
            produto = await produto.buscarProduto(req.params.id);
        }

        let listaMarca = await marca.listarMarcas();
        let listaCategoria = await categoria.listarCategorias();
        res.render("produtos/alterarProduto", { produtoAlter: produto, listaMarcas: listaMarca, listaCategorias: listaCategoria });
    }

    // Altera nome, descrição, marca, categoria, status e (se enviada) a imagem
    async alterarProduto(req, res) {
        let ok = false;
        let msg = "";

        try {
            if (req.body.id != undefined && req.body.id != "" &&
                req.body.nome != undefined && req.body.nome.trim() != "" &&
                req.body.id_marca != "" && req.body.id_marca != "0" &&
                req.body.ativo != "" &&
                req.body.id_categoria != "" && req.body.id_categoria != "0") {

                // sem arquivo novo: null = mantém a imagem atual
                let imagem = null;
                if (req.file != null) {
                    imagem = req.file.buffer;
                }

                let produto = new ProdutoModel(
                    req.body.id,
                    req.body.nome.trim(),
                    req.body.descricao || "",
                    0,
                    imagem,
                    req.body.ativo,
                    0,
                    req.body.id_marca,
                    req.body.id_categoria,
                );

                ok = await produto.cadastrar();
            } else {
                msg = "Preencha todos os campos obrigatórios.";
            }
        } catch (e) {
            console.log(e);
            msg = "Erro ao alterar produto.";
        }

        res.send({ ok: ok, msg: msg });
    }
}

module.exports = ProdutoController;