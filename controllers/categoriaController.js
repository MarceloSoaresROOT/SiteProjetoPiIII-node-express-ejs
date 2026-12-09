const categoriaModel = require("../models/categoriaModel");

class categoriasController {

    // Tela de listagem (views/categorias/categorias.ejs)
    async listarView(req, res) {
        let categoria = new categoriaModel();
        let lista = await categoria.listarCategorias();

        // números dos cards do topo da tela
        let comProdutos = 0;
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].total_produtos > 0) {
                comProdutos++;
            }
        }

        res.render('categorias/categorias', {
            lista: lista,
            totalCategorias: lista.length,
            categoriasComProdutos: comProdutos,
            categoriasSemProdutos: lista.length - comProdutos
        });
    }

    // Cadastrar nova categoria
    async cadastrar(req, res) {
        let nome = req.body.nome ? req.body.nome.trim() : "";
        let descricao = req.body.descricao
            ? req.body.descricao.trim() : "";

        if (nome.length >= 2 && nome.length <= 100 &&
            descricao.length <= 255) {

            let categoria = new categoriaModel();

            if (await categoria.existeNome(nome, 0)) {
                res.send({
                    ok: false,
                    msg: "Já existe uma categoria com esse nome!"
                });
                return;
            }

            // descrição é opcional: vazia vai como null
            categoria = new categoriaModel(0, nome,
                descricao != "" ? descricao : null, 0);

            let result = await categoria.gravar();

            if (result) {
                res.send({
                    ok: true,
                    msg: "Categoria cadastrada com sucesso!"
                });
            }
            else {
                res.send({
                    ok: false,
                    msg: "Erro ao cadastrar categoria!"
                });
            }
        }
        else {
            res.send({
                ok: false,
                msg: "Parâmetros preenchidos incorretamente!"
            });
        }
    }

    // Alterar categoria existente
    async alterar(req, res) {
        let id = Number(req.body.id);
        let nome = req.body.nome ? req.body.nome.trim() : "";
        let descricao = req.body.descricao
            ? req.body.descricao.trim() : "";

        if (id > 0 && nome.length >= 2 && nome.length <= 100 &&
            descricao.length <= 255) {

            let categoria = new categoriaModel();

            if (await categoria.obter(id) == null) {
                res.send({
                    ok: false,
                    msg: "Categoria não encontrada!"
                });
                return;
            }

            if (await categoria.existeNome(nome, id)) {
                res.send({
                    ok: false,
                    msg: "Já existe outra categoria com esse nome!"
                });
                return;
            }

            categoria = new categoriaModel(id, nome,
                descricao != "" ? descricao : null, 0);

            let result = await categoria.gravar();

            if (result) {
                res.send({
                    ok: true,
                    msg: "Categoria alterada com sucesso!"
                });
            }
            else {
                res.send({
                    ok: false,
                    msg: "Erro ao alterar categoria!"
                });
            }
        }
        else {
            res.send({
                ok: false,
                msg: "Parâmetros preenchidos incorretamente!"
            });
        }
    }

    // Excluir categoria (bloqueia se tiver produtos)
    async excluir(req, res) {
        if (req.body.id != null && req.body.id != "") {
            let categoria = new categoriaModel();

            let qtd = await categoria.contarProdutos(req.body.id);

            if (qtd > 0) {
                res.send({
                    ok: false,
                    msg: "Não é possível excluir: a categoria possui " +
                        qtd + " produto(s) vinculado(s). " +
                        "Altere a categoria desses produtos primeiro."
                });
                return;
            }

            let ok = await categoria.excluir(req.body.id);

            if (ok) {
                res.send({
                    ok: true,
                    msg: "Categoria excluída com sucesso!"
                });
            }
            else {
                res.send({
                    ok: false,
                    msg: "Erro ao excluir categoria!"
                });
            }
        }
        else {
            res.send({
                ok: false,
                msg: "O id para exclusão não foi enviado!"
            });
        }
    }
}

module.exports = categoriasController;
