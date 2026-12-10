const ProdutoModel = require("../models/produtoModel");
const itens_promocao = require("../models/promocaoItem");
const Pedido = require("../models/pedidoModel");

class Quitandacontroller {

    async rotaPrincipal(req, res) {
        let vitrine = new ProdutoModel();
        let lista = await vitrine.vitrine();
        let vitrinePromo = new itens_promocao();
        let listarPromo = await vitrinePromo.listarpromoVitrine();

        // Aviso para o cliente: pedidos aprovados pelo funcionário que ele ainda não viu
        let avisos = [];

        if (req.session.cliente) {
            let pedido = new Pedido();
            avisos = await pedido.listarAprovadosSemAviso(
                req.session.cliente.id_pessoa);

            for (let i = 0; i < avisos.length; i++) {
                await pedido.marcarAvisado(avisos[i].id_pedido);
            }
        }

        res.render('home/index', { lista, listarPromo, avisos, layout: false });
    }

    rotagestao_produtos(req, res) {
        res.render('gestao/gestao-produtos');
    }

}

module.exports = Quitandacontroller;
