const pedidoModel = require("../models/pedidoModel");
const item_pedido = require("../models/item_pedidoModel");

class pedidoItensController
{

    async listar(req, res)
    {
        try {
            let idPessoa = 1; // padrão até o login ficar pronto

            let pedidos = await new pedidoModel().listarPorPessoa(idPessoa);

            res.render("itensView/pedidosLista", { pedidos });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao listar os pedidos.");
        }
    }

    async listarItens(req, res)
    {
        try {
            let id = req.params.id;

            let pedido = await new pedidoModel().obter(id);

            if (pedido == null) {
                return res.status(404).send("Pedido não encontrado.");
            }

            let itens = await new item_pedido().listarPorPedido(id);

            res.render("itensView/itensTela", {
                pedido,
                itens,
                novo: req.query.novo === "1"
            });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao listar os itens do pedido.");
        }
    }
}

module.exports = pedidoItensController;