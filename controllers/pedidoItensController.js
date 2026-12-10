const pedidoModel = require("../models/pedidoModel");
const item_pedido = require("../models/item_pedidoModel");
const ContaReceber = require("../models/contaReceberModel");

class pedidoItensController {

    async listar(req, res) {
        try {
            let idPessoa = req.session.cliente.id_pessoa;

            let pedidos = await new pedidoModel().listarPorPessoa(idPessoa);

            res.render("itensView/pedidosLista", { pedidos, layout: "layoutLoja" });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao listar os pedidos.");
        }
    }

    async listarItens(req, res) {
        try {
            let id = req.params.id;

            let pedido = await new pedidoModel().obter(id);

            // o cliente só vê os pedidos dele
            if (pedido == null ||
                pedido.id_pessoa != req.session.cliente.id_pessoa) {
                return res.status(404).send("Pedido não encontrado.");
            }

            let itens = await new item_pedido().listarPorPedido(id);

            // já escolheu o pagamento? (pedido finalizado)
            let conta = await new ContaReceber().obterPorPedido(id);

            res.render("itensView/itensTela", {
                pedido,
                itens,
                temPagamento: conta != null,
                novo: req.query.novo === "1",
                layout: "layoutLoja"
            });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao listar os itens do pedido.");
        }
    }
}

module.exports = pedidoItensController;