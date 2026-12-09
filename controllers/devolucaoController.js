const DevolucaoModel = require("../models/DevolucaoModel");
const ItemDevolucaoModel = require("../models/ItemDevolucaoModel");
const Pedido = require("../models/pedidoModel");

class devolucaoController {

    // GET /devolucoes/pedido/:id
    // Tela para o cliente escolher os itens do pedido a devolver
    async tela(req, res) {

        try {
            let idPessoa = req.session.cliente.id_pessoa;
            let pedido = await new Pedido().obter(req.params.id);

            // só o dono do pedido enxerga a tela
            if (pedido == null ||
                String(pedido.id_pessoa) !== String(idPessoa)) {
                return res.status(404)
                    .send("Pedido não encontrado.");
            }

            // só pedidos concluídos aceitam devolução
            if (!DevolucaoModel.pedidoConcluido(pedido.status)) {
                return res.redirect("/pedidos/" + pedido.id_pedido);
            }

            let devolucao = new DevolucaoModel();

            let itens = await devolucao.listarItensDevolviveis(
                pedido.id_pedido
            );
            let historico = await devolucao.listarPorPedido(
                pedido.id_pedido
            );

            res.render("devolucoes/devolucao", {
                pedido,
                itens,
                historico,
                motivos: ItemDevolucaoModel.MOTIVOS
            });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao abrir a tela de devolução.");
        }
    }

    // POST /devolucoes/gravar  (JSON)
    // { id_pedido, itens: [ { id_produto, id_lote,
    //   quantidade, motivo, observacao } ] }
    async gravar(req, res) {

        let idPedido = parseInt(req.body.id_pedido);
        let itensRecebidos = req.body.itens;

        if (!(idPedido > 0)) {
            return res.send({ ok: false,
                msg: "Pedido inválido." });
        }

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({ ok: false,
                msg: "Escolha pelo menos um item " +
                     "para devolver." });
        }

        let itens = [];
        let usados = [];

        for (let i = 0; i < itensRecebidos.length; i++) {

            let it = itensRecebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idProduto = parseInt(it.id_produto);
            let idLote = parseInt(it.id_lote);
            let qtd = Number(it.quantidade);
            let motivo = String(it.motivo || "");
            let obs = String(it.observacao || "").trim();

            if (!(idProduto > 0) || !(idLote > 0)) {
                return res.send({ ok: false,
                    msg: n + "item inválido." });
            }

            // o mesmo item do pedido só entra uma vez
            let chave = idProduto + "-" + idLote;
            if (usados.includes(chave)) {
                return res.send({ ok: false,
                    msg: n + "o mesmo item foi " +
                         "adicionado duas vezes." });
            }
            usados.push(chave);

            // (o máximo que pode devolver é conferido no model)
            if (!Number.isInteger(qtd) || qtd < 1) {
                return res.send({ ok: false,
                    msg: n + "a quantidade deve ser um " +
                         "número inteiro maior que zero." });
            }

            // lista fixa de motivos
            if (!ItemDevolucaoModel.MOTIVOS.includes(motivo)) {
                return res.send({ ok: false,
                    msg: n + "selecione o motivo." });
            }

            if (motivo == "Outro" && obs == "") {
                return res.send({ ok: false,
                    msg: n + "descreva o motivo " +
                         "quando escolher Outro." });
            }

            if (obs.length > 255) {
                return res.send({ ok: false,
                    msg: n + "a observação pode ter " +
                         "até 255 caracteres." });
            }

            // o lote NÃO vem da tela como verdade: o model só
            // aceita o par produto + lote que existe no pedido
            itens.push(new ItemDevolucaoModel(
                idProduto, idLote, "", "", qtd, motivo, obs
            ));
        }

        try {
            let idPessoa = req.session.cliente.id_pessoa;
            let pedido = await new Pedido().obter(idPedido);

            // só o dono do pedido devolve
            if (pedido == null ||
                String(pedido.id_pessoa) !== String(idPessoa)) {
                return res.send({ ok: false,
                    msg: "Pedido não encontrado." });
            }

            let devolucao = new DevolucaoModel(
                0, idPedido, "", itens
            );

            let id = await devolucao.gravar();

            let msg = "Devolução nº " + id + " registrada! ";

            if (devolucao.qtd_estoque > 0 &&
                devolucao.qtd_descarte > 0) {
                msg += "Os itens próprios voltaram ao estoque " +
                       "e os itens com defeito foram para " +
                       "o descarte.";
            }
            else if (devolucao.qtd_descarte > 0) {
                msg += "Os itens com defeito foram para " +
                       "o descarte.";
            }
            else {
                msg += "Os itens voltaram ao estoque.";
            }

            res.send({ ok: true, msg: msg, id_devolucao: id });
        }
        catch (erro) {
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
                msg: "Erro ao gravar a devolução. " +
                     "Nada foi gravado."
            });
        }
    }
}

module.exports = devolucaoController;
