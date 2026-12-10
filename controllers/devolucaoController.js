const DevolucaoModel = require("../models/DevolucaoModel");
const ItemDevolucaoModel = require("../models/ItemDevolucaoModel");

// Efetuar Devolução (funcionário, tela Descarte / Devolução)
class devolucaoController {

    // GET /devolucoes/pedido/:id  (JSON)
    async itensPedido(req, res) {

        let id = parseInt(req.params.id);

        if (!(id > 0)) {
            return res.send({ ok: false, msg: "Pedido inválido." });
        }

        let itens = await new DevolucaoModel()
            .listarItensDevolviveis(id);

        res.send({ ok: true, itens: itens });
    }

    // POST /devolucoes/gravar
    async gravar(req, res) {

        let idPedido = parseInt(req.body.id_pedido);
        let itensRecebidos = req.body.itens;

        if (!(idPedido > 0)) {
            return res.send({
                ok: false,
                msg: "Selecione o pedido."
            });
        }

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({
                ok: false,
                msg: "Informe a quantidade devolvida de " +
                    "pelo menos um item."
            });
        }

        let itens = [];
        let usados = [];

        for (let i = 0; i < itensRecebidos.length; i++) {

            let it = itensRecebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idProduto = parseInt(it.id_produto);
            let idLote = parseInt(it.id_lote);
            let qtd = Number(it.quantidade);

            if (!(idProduto > 0) || !(idLote > 0)) {
                return res.send({
                    ok: false,
                    msg: n + "item inválido."
                });
            }

            let chave = idProduto + "|" + idLote;
            if (usados.includes(chave)) {
                return res.send({
                    ok: false,
                    msg: n + "item repetido."
                });
            }
            usados.push(chave);

            // o máximo é conferido no model
            if (!Number.isInteger(qtd) || qtd < 1) {
                return res.send({
                    ok: false,
                    msg: n + "a quantidade deve ser um " +
                        "número inteiro maior que zero."
                });
            }

            itens.push(new ItemDevolucaoModel(
                idProduto, idLote, "", "", qtd,
                ItemDevolucaoModel.MOTIVO, ""
            ));
        }

        // funcionário logado
        let idFuncionario = req.session.funcionario.id_pessoa;

        let dev = new DevolucaoModel(
            0, idPedido, idFuncionario, itens
        );

        try {
            let id = await dev.gravar();

            res.send({
                ok: true,
                msg: "Devolução nº " + id + " registrada! " +
                    "Os produtos voltaram ao estoque."
            });
        }
        catch (erro) {
            if (erro.mensagemUsuario) {
                return res.send({
                    ok: false,
                    msg: erro.mensagemUsuario +
                        " Nada foi gravado."
                });
            }

            console.log(erro);
            res.send({
                ok: false,
                msg: "Erro ao gravar a devolução. " +
                    "Nada foi gravado."
            });
        }
    }

    // GET /devolucoes/itens/:id  (JSON)  itens de uma devolução
    async itens(req, res) {

        let id = parseInt(req.params.id);

        if (!(id > 0)) {
            return res.send({
                ok: false,
                msg: "Devolução inválida."
            });
        }

        let itens = await new DevolucaoModel().listarItens(id);

        res.send({ ok: true, itens: itens });
    }
}

module.exports = devolucaoController;
