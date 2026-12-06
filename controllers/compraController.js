const CompraModel = require("../models/compraModel");
const ItemCompraModel = require("../models/itemCompraModel");

// Data de hoje no formato do banco (AAAA-MM-DD),
// no fuso do computador que roda o servidor
function hojeISO() {
    let d = new Date();
    let ano = d.getFullYear();
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

class compraController {

    // GET /compras
    async compraView(req, res) {

        let compra = new CompraModel();

        let fornecedores = await compra.listarFornecedores();
        let produtos = await compra.listarProdutos();
        let compras = await compra.listarCompras();

        res.render("compras/compra", {
            fornecedores,
            produtos,
            compras,
            hoje: hojeISO()
        });
    }

    // POST /compras/gravar  (JSON)
    // { id_fornecedor, itens: [ { id_produto,
    //   numero_lote, data_validade, quantidade,
    //   custo_unitario } ] }
    async gravar(req, res) {

        let idFornecedor = parseInt(req.body.id_fornecedor);
        let itensRecebidos = req.body.itens;

        if (!(idFornecedor > 0)) {
            return res.send({
                ok: false,
                msg: "Selecione o fornecedor."
            });
        }

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({
                ok: false,
                msg: "Adicione pelo menos um item à compra."
            });
        }

        let hoje = hojeISO();
        let itens = [];
        let chaves = [];

        for (let i = 0; i < itensRecebidos.length; i++) {

            let it = itensRecebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idProduto = parseInt(it.id_produto);
            let numeroLote = String(it.numero_lote || "")
                .trim().toUpperCase();
            let validade = String(it.data_validade || "");
            let quantidade = Number(it.quantidade);
            let custo = Number(it.custo_unitario);

            if (!(idProduto > 0)) {
                return res.send({ ok: false,
                    msg: n + "selecione o produto." });
            }

            if (numeroLote == ""
                || numeroLote.length > 50) {
                return res.send({ ok: false,
                    msg: n + "informe o número do lote " +
                         "(até 50 caracteres)." });
            }

            if (!/^\d{4}-\d{2}-\d{2}$/.test(validade)) {
                return res.send({ ok: false,
                    msg: n + "informe a validade." });
            }

            // texto AAAA-MM-DD pode ser comparado direto
            if (validade < hoje) {
                return res.send({ ok: false,
                    msg: n + "a validade não pode ser " +
                         "anterior a hoje." });
            }

            if (!Number.isInteger(quantidade)
                || quantidade <= 0) {
                return res.send({ ok: false,
                    msg: n + "a quantidade deve ser um " +
                         "número inteiro maior que zero." });
            }

            if (!(custo > 0)) {
                return res.send({ ok: false,
                    msg: n + "o custo unitário deve ser " +
                         "maior que zero." });
            }

            // mesmo produto + mesmo lote 2x na compra
            let chave = idProduto + "|" + numeroLote;
            if (chaves.includes(chave)) {
                return res.send({ ok: false,
                    msg: n + "o lote " + numeroLote +
                         " está repetido nesta compra." });
            }
            chaves.push(chave);

            itens.push(new ItemCompraModel(
                idProduto,
                "",
                0,
                numeroLote,
                validade,
                quantidade,
                Math.round(custo * 100) / 100
            ));
        }

        // funcionário que está logado
        let idFuncionario = req.session.funcionario.id_pessoa;

        let compra = new CompraModel(
            0, idFornecedor, idFuncionario, itens
        );

        try {
            let idCompra = await compra.gravar();

            res.send({
                ok: true,
                msg: "Compra nº " + idCompra +
                     " registrada! Estoque atualizado.",
                id_compra: idCompra
            });
        }
        catch (erro) {
            // erro de regra (ex.: lote repetido)
            if (erro.mensagemUsuario) {
                return res.send({
                    ok: false,
                    msg: erro.mensagemUsuario +
                         " Nada foi gravado."
                });
            }

            console.error(erro);
            res.send({
                ok: false,
                msg: "Erro ao gravar a compra. " +
                     "Nada foi gravado."
            });
        }
    }

    // GET /compras/itens/:id  (JSON)
    async itens(req, res) {

        let id = parseInt(req.params.id);

        if (!(id > 0)) {
            return res.send({
                ok: false,
                msg: "Compra inválida."
            });
        }

        let compra = new CompraModel();
        let itens = await compra.listarItens(id);

        res.send({ ok: true, itens: itens });
    }
}

module.exports = compraController;
