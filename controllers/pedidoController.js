const item_pedido = require("../models/item_pedidoModel");
const loteModel = require("../models/loteModel");
const Pedido = require("../models/pedidoModel");
const ProdutoModel = require("../models/produtoModel");
const itens_promocao = require("../models/promocaoItem");
const ContaReceber = require("../models/contaReceberModel");

class PedidoController {
    // POST /pedidos/gravar
    async gravar(req, res) {
        let ok = true;
        let msg = "";
        let p = new Pedido();

        try {
            let carrinho = Array.isArray(req.body) ? req.body : [];

            if (carrinho.length == 0) {
                ok = false;
                msg = "Coloque um item no carrinho";
            }

            let prod = new ProdutoModel();
            let lote = new loteModel();
            let promoItens = new itens_promocao();

            // o mesmo produto pode vir em mais de uma linha (normal + promoção)
            let totalPorProduto = {};
            let nomes = {};

            for (let i = 0; ok && i < carrinho.length; i++) {
                let produto_id = carrinho[i].id;
                let quantidade = Number(carrinho[i].quantidade);
                let nomeProd = carrinho[i].nome;
                let id_promo = carrinho[i].id_promocao;

                if (!(quantidade > 0) || !Number.isInteger(quantidade)) {
                    ok = false;
                    msg = "Quantidade inválida para " + nomeProd;
                    break;
                }

                if (id_promo) {
                    let promo = await promoItens.buscarItemPromo(
                        id_promo, produto_id, carrinho[i].id_lote);

                    if (!promo) {
                        ok = false;
                        msg = "A promoção de " + nomeProd + " não está mais disponível. Remova o item do carrinho.";
                        break;
                    }
                    if (promo.disponivel < quantidade) {
                        ok = false;
                        msg = "Estoque insuficiente na promoção de " + nomeProd +
                            " (disponível: " + promo.disponivel + ").";
                        break;
                    }
                }

                totalPorProduto[produto_id] =
                    (totalPorProduto[produto_id] || 0) + quantidade;
                nomes[produto_id] = nomeProd;
            }

            // estoque geral de cada produto (normal + promoção)
            if (ok) {
                for (let produto_id in totalPorProduto) {
                    let quantidade = totalPorProduto[produto_id];
                    let totalLotes = await lote.somarLotes(produto_id);

                    if (!await prod.consultaEstoque(produto_id, quantidade) ||
                        totalLotes < quantidade) {
                        ok = false;
                        msg = "Estoque insuficiente para " + nomes[produto_id] +
                            " (disponível: " + totalLotes + ").";
                        break;
                    }
                }
            }

            // gravação
            if (ok) {
                p.data_pedido = new Date();
                p.id_pessoa = req.session.cliente.id_pessoa;

                if (await p.cadastrar()) {
                    let valorTotal = 0;

                    for (let i = 0; i < carrinho.length; i++) {
                        let produto_id = carrinho[i].id;
                        let quantidade = Number(carrinho[i].quantidade);
                        let id_promo = carrinho[i].id_promocao;

                        if (id_promo) {
                            // preço e lote vêm do banco, não do navegador
                            let promoProd = await promoItens.buscarItemPromo(
                                id_promo, produto_id, carrinho[i].id_lote);

                            let item = new item_pedido();
                            item.id_pedido = p.id_pedido;
                            item.id_produto = produto_id;
                            item.id_lote = promoProd.id_lote;
                            item.itens_qntd = quantidade;
                            item.itens_valor = promoProd.valor * quantidade;
                            item.itens_valorUnidade = promoProd.valor;
                            valorTotal += item.itens_valor;
                            await item.gravar();

                            // abate do lote e da quantidade promocional
                            await lote.atualizarLote(promoProd.id_lote, quantidade);
                            await promoItens.baixarItensPromo(
                                promoProd.id_promocao, produto_id,
                                quantidade, promoProd.id_lote);
                        }
                        else {
                            let produto = await prod.buscarProduto(produto_id);

                            // lotes que vencem primeiro saem primeiro
                            let lotes = await lote.buscarLotes(produto_id);
                            let restante = quantidade;

                            for (let j = 0; j < lotes.length; j++) {
                                if (restante > 0) {
                                    let retirada = Math.min(restante, lotes[j].quantidade_atual);
                                    let item = new item_pedido();

                                    item.id_pedido = p.id_pedido;
                                    item.id_produto = produto_id;
                                    item.id_lote = lotes[j].id_lote;
                                    item.itens_qntd = retirada;
                                    item.itens_valor = produto.preco * retirada;
                                    item.itens_valorUnidade = produto.preco;
                                    valorTotal += item.itens_valor;
                                    await item.gravar();

                                    await lote.atualizarLote(lotes[j].id_lote, retirada);
                                    restante -= retirada;
                                }
                            }
                        }

                        // estoque geral do produto (vale para os dois casos)
                        await prod.atualizarEstoque(produto_id, quantidade);
                    }

                    p.valor_total = Math.round(valorTotal * 100) / 100;
                    await p.atualizarValorTotal();
                }
                else {
                    ok = false;
                    msg = "Erro ao gravar pedido";
                }
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Não foi possível concluir o pedido. Tente novamente.";
        }

        res.send({ ok: ok, msg: msg, id_pedido: p.id_pedido });
    }

    async cancelarPedido(id_pedido, novoStatus = "Cancelado") {
        let p = await new Pedido().obter(id_pedido);

        if (p == null) {
            return { ok: false, msg: "Pedido não encontrado." };
        }
        if (String(p.status).toLowerCase() !== "pendente") {
            return { ok: false, msg: "Só é possível cancelar pedidos pendentes." };
        }

        // marca primeiro, para não devolver o estoque duas vezes
        p.status = novoStatus;
        await p.atualizarStatus();

        // o pagamento que estava aguardando também é cancelado
        await new ContaReceber().cancelarPorPedido(id_pedido);

        let prod = new ProdutoModel();
        let lote = new loteModel();
        let itens = await new item_pedido().listarPorPedido(id_pedido);

        for (let i = 0; i < itens.length; i++) {
            await lote.devolverLote(itens[i].id_lote, itens[i].itens_qntd);
            await prod.devolverEstoque(itens[i].id_produto, itens[i].itens_qntd);
        }

        return { ok: true, msg: "" };
    }

    async cancelar(req, res) {
        try {
            // o cliente só cancela pedido dele
            let pedido = await new Pedido().obter(req.body.id_pedido);

            if (pedido == null ||
                pedido.id_pessoa != req.session.cliente.id_pessoa) {
                return res.send({ ok: false, msg: "Pedido não encontrado." });
            }

            let r = await new PedidoController().cancelarPedido(req.body.id_pedido);
            res.send(r);
        } catch (erro) {
            console.log(erro);
            res.send({ ok: false, msg: "Erro ao cancelar o pedido." });
        }
    }
}

module.exports = PedidoController;
