const Pedido = require("../models/pedidoModel");
const Entrega = require("../models/entregaModel");
const Endereco = require("../models/enderecoModel");
const item_pedido = require("../models/item_pedidoModel");
const ContaReceber = require("../models/contaReceberModel");

const FORMAS = ["PIX", "CARTAO_CREDITO", "CARTAO_DEBITO", "BOLETO", "DINHEIRO"];

class PagamentoController
{
    // GET /pedidos/:id/pagamento
    async tela(req, res)
    {
        try {
            let pedido = await new Pedido().obter(req.params.id);

            if (pedido == null) {
                return res.status(404).send("Pedido não encontrado.");
            }

            // só pedidos pendentes seguem no fluxo de compra
            if (String(pedido.status).toLowerCase() !== "pendente") {
                console.log("pagamento: pedido " + pedido.id_pedido + " está com status '" + pedido.status + "', voltando para os itens");
                return res.redirect("/pedidos/" + pedido.id_pedido);
            }

            // a etapa de entrega vem antes do pagamento
            let entrega = await new Entrega().obterPorPedido(pedido.id_pedido);

            if (entrega == null) {
                console.log("pagamento: nenhuma entrega encontrada para o pedido " + pedido.id_pedido + ", voltando para a entrega");
                return res.redirect("/pedidos/" + pedido.id_pedido + "/entrega");
            }

            let endereco = entrega.id_endereco ? await new Endereco().obter(entrega.id_endereco) : null;
            let itens = await new item_pedido().listarPorPedido(pedido.id_pedido);
            let conta = await new ContaReceber().obterPorPedido(pedido.id_pedido);

            res.render("pagamentoView/pagamentoTela", { pedido, itens, entrega, endereco, conta });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao abrir a tela de pagamento.");
        }
    }

    // POST /pedidos/pagamento
    async gravar(req, res)
    {
        let ok = true;
        let msg = "";

        try {
            let b = req.body;
            let pedido = await new Pedido().obter(b.id_pedido);

            if (pedido == null) {
                ok = false;
                msg = "Pedido não encontrado.";
            }
            else if (String(pedido.status).toLowerCase() !== "pendente") {
                ok = false;
                msg = "Este pedido não aceita mais alteração de pagamento.";
            }
            else if (FORMAS.indexOf(b.forma_pagamento) < 0) {
                ok = false;
                msg = "Escolha a forma de pagamento.";
            }
            else if (await new Entrega().obterPorPedido(pedido.id_pedido) == null) {
                ok = false;
                msg = "Informe a entrega antes de pagar.";
            }
            else {
                // o valor vem do pedido gravado no banco, nunca da tela
                let valor = Number(pedido.valor_total);
                let existente = await new ContaReceber().obterPorPedido(pedido.id_pedido);

                if (!(valor > 0)) {
                    ok = false;
                    msg = "Pedido sem valor a pagar.";
                }
                else if (existente != null && existente.status === "PENDENTE") {
                    // já tinha escolhido antes: só troca a forma de pagamento
                    existente.forma_pagamento = b.forma_pagamento;
                    existente.valor = valor;
                    await existente.atualizarForma();
                }
                else if (existente != null && existente.status === "RECEBIDO") {
                    ok = false;
                    msg = "O pagamento deste pedido já foi recebido.";
                }
                else {
                    let c = new ContaReceber();
                    c.id_pedido = pedido.id_pedido;
                    c.valor = valor;
                    c.forma_pagamento = b.forma_pagamento;
                    c.status = "PENDENTE";

                    if (!await c.cadastrar()) {
                        ok = false;
                        msg = "Não foi possível registrar o pagamento.";
                    }
                }
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao registrar o pagamento.";
        }

        res.send({ ok: ok, msg: msg });
    }

    // GET /contas-receber  (gestão): lista os recebimentos
    async listarContas(req, res)
    {
        try {
            let contas = await new ContaReceber().listar();

            res.render("gestaoView/contasReceber", { contas });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao listar as contas a receber.");
        }
    }

    // Uso da GESTÃO (funcionário): confirma que o dinheiro entrou e marca o pedido como pago.
    // Não registre essa rota publicamente: só depois que a gestão tiver login de funcionário.
    async confirmarRecebimento(req, res)
    {
        let ok = true;
        let msg = "";

        try {
            let pedido = await new Pedido().obter(req.body.id_pedido);
            let conta = pedido ? await new ContaReceber().obterPorPedido(pedido.id_pedido) : null;

            if (pedido == null || conta == null) {
                ok = false;
                msg = "Pedido ou pagamento não encontrado.";
            }
            else if (conta.status !== "PENDENTE") {
                ok = false;
                msg = "Este pagamento não está pendente.";
            }
            else {
                await conta.confirmar();

                pedido.status = "Pago";
                await pedido.atualizarStatus();
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao confirmar o recebimento.";
        }

        res.send({ ok: ok, msg: msg });
    }
}

module.exports = PagamentoController;
