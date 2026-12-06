const Pedido = require("../models/pedidoModel");
const Entrega = require("../models/entregaModel");
const Endereco = require("../models/enderecoModel");
const item_pedido = require("../models/item_pedidoModel");

class EntregaController
{
    // GET /pedidos/:id/entrega
    async tela(req, res)
    {
        try {
            let pedido = await new Pedido().obter(req.params.id);

            if (pedido == null) {
                return res.status(404).send("Pedido não encontrado.");
            }

            // só pedidos pendentes seguem no fluxo de compra
            if (String(pedido.status).toLowerCase() !== "pendente") {
                console.log("entrega: pedido " + pedido.id_pedido + " está com status '" + pedido.status + "', voltando para os itens");
                return res.redirect("/pedidos/" + pedido.id_pedido);
            }

            // endereços de quem fez o pedido e, se já escolheu antes, a entrega gravada
            let enderecos = await new Endereco().listarPorPessoa(pedido.id_pessoa);
            let entrega = await new Entrega().obterPorPedido(pedido.id_pedido);

            // itens do pedido, para o resumo (a pessoa não precisa sair do fluxo para conferir)
            let itens = await new item_pedido().listarPorPedido(pedido.id_pedido);

            res.render("entrega/entregaTela", { pedido, enderecos, entrega, itens });
        } catch (erro) {
            console.log(erro);
            res.status(500).send("Erro ao abrir a tela de entrega.");
        }
    }

    // POST /pedidos/entrega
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
                msg = "Este pedido não aceita mais alteração de entrega.";
            }
            else if (b.modalidade !== "ENTREGA" && b.modalidade !== "RETIRADA") {
                ok = false;
                msg = "Escolha como deseja receber o pedido.";
            }
            else {
                let id_endereco = null;

                if (b.modalidade === "ENTREGA")
                {
                    if (b.id_endereco)
                    {
                        // endereço já cadastrado: precisa ser da pessoa dona do pedido
                        let end = await new Endereco().obter(b.id_endereco);

                        if (end == null || String(end.id_pessoa) !== String(pedido.id_pessoa)) {
                            ok = false;
                            msg = "Endereço inválido.";
                        } else {
                            id_endereco = end.id_endereco;
                        }
                    }
                    else if (b.novo && b.novo.cep && b.novo.logradouro && b.novo.cidade && b.novo.uf)
                    {
                        // endereço novo: grava na tb_endereco, sempre para a pessoa do pedido
                        let existentes = await new Endereco().listarPorPessoa(pedido.id_pessoa);

                        let e = new Endereco();
                        e.id_pessoa = pedido.id_pessoa;
                        e.cep = b.novo.cep;
                        e.logradouro = b.novo.logradouro;
                        e.numero = b.novo.numero || null;
                        e.complemento = b.novo.complemento || null;
                        e.bairro = b.novo.bairro || null;
                        e.cidade = b.novo.cidade;
                        e.uf = String(b.novo.uf).toUpperCase();
                        e.principal = existentes.length == 0 ? "S" : "N";

                        if (await e.cadastrar()) {
                            id_endereco = e.id_endereco;
                        } else {
                            ok = false;
                            msg = "Não foi possível cadastrar o endereço.";
                        }
                    }
                    else {
                        ok = false;
                        msg = "Escolha ou cadastre um endereço de entrega.";
                    }
                }

                if (ok)
                {
                    let ent = new Entrega();
                    ent.id_pedido = pedido.id_pedido;
                    ent.modalidade = b.modalidade;
                    ent.status = "Pendente";
                    ent.id_endereco = id_endereco;   // null na retirada

                    await ent.gravar();

                    // confere se a entrega realmente ficou gravada (o insert pode falhar sem lançar erro)
                    if (await new Entrega().obterPorPedido(pedido.id_pedido) == null) {
                        ok = false;
                        msg = "Não foi possível gravar a entrega.";
                    }
                }
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao gravar a entrega.";
        }

        res.send({ ok: ok, msg: msg });
    }
}

module.exports = EntregaController;
