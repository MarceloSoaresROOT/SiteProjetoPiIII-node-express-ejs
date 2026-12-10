const CompraModel = require("../models/compraModel");
const ItemCompraModel = require("../models/itemCompraModel");

// Data de hoje no formato do banco, no fuso do computador que roda o servidor
function hojeISO() {
    let d = new Date();
    let ano = d.getFullYear();
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

// Confere os dados da compra que vieram da tela
function lerCompra(body) {

    let idFornecedor = parseInt(body.id_fornecedor);
    let itensRecebidos = body.itens;

    if (!(idFornecedor > 0)) {
        return { msg: "Selecione o fornecedor." };
    }

    if (!Array.isArray(itensRecebidos)
        || itensRecebidos.length == 0) {
        return { msg: "Adicione pelo menos um item à compra." };
    }

    let itens = [];
    let produtos = [];

    for (let i = 0; i < itensRecebidos.length; i++) {

        let it = itensRecebidos[i];
        let n = "Item " + (i + 1) + ": ";

        let idProduto = parseInt(it.id_produto);
        let quantidade = Number(it.quantidade);
        let custo = Number(it.custo_unitario);

        if (!(idProduto > 0)) {
            return { msg: n + "selecione o produto." };
        }

        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            return {
                msg: n + "a quantidade deve ser um " +
                    "número inteiro maior que zero."
            };
        }

        if (!(custo > 0)) {
            return {
                msg: n + "o custo unitário deve ser " +
                    "maior que zero."
            };
        }

        // o mesmo produto 2x na compra
        if (produtos.includes(idProduto)) {
            return { msg: n + "este produto já está na compra." };
        }
        produtos.push(idProduto);

        // lote e validade ficam para o Registrar lote
        itens.push(new ItemCompraModel(
            idProduto,
            "",
            0,
            "",
            null,
            quantidade,
            Math.round(custo * 100) / 100
        ));
    }

    return { idFornecedor: idFornecedor, itens: itens };
}

// Resposta padrão quando o model lança um erro
function responderErro(res, erro, texto) {
    // erro de regra (ex.: compra com lote já registrado)
    if (erro.mensagemUsuario) {
        return res.send({
            ok: false,
            msg: erro.mensagemUsuario + " Nada foi gravado."
        });
    }

    console.log(erro);
    res.send({ ok: false, msg: texto + " Nada foi gravado." });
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

    // POST /compras/gravar
    async gravar(req, res) {

        let dados = lerCompra(req.body);

        if (dados.msg) {
            return res.send({ ok: false, msg: dados.msg });
        }

        // funcionário que está logado
        let idFuncionario = req.session.funcionario.id_pessoa;

        let compra = new CompraModel(
            0, dados.idFornecedor, idFuncionario, dados.itens
        );

        try {
            let idCompra = await compra.gravar();

            res.send({
                ok: true,
                msg: "Compra nº " + idCompra + " registrada! " +
                    "Agora registre o lote " +
                    CompraModel.numeroLote(idCompra) +
                    " (validade e preço de venda) para " +
                    "o estoque entrar.",
                id_compra: idCompra
            });
        }
        catch (erro) {
            responderErro(res, erro, "Erro ao gravar a compra.");
        }
    }

    // POST /compras/alterar
    async alterar(req, res) {

        let idCompra = parseInt(req.body.id_compra);

        if (!(idCompra > 0)) {
            return res.send({ ok: false, msg: "Compra inválida." });
        }

        let dados = lerCompra(req.body);

        if (dados.msg) {
            return res.send({ ok: false, msg: dados.msg });
        }

        let compra = new CompraModel(
            idCompra, dados.idFornecedor, 0, dados.itens
        );

        try {
            await compra.alterar();

            res.send({
                ok: true,
                msg: "Compra nº " + idCompra + " alterada!"
            });
        }
        catch (erro) {
            responderErro(res, erro, "Erro ao alterar a compra.");
        }
    }

    // POST /compras/excluir  (JSON) { id_compra }
    async excluir(req, res) {

        let idCompra = parseInt(req.body.id_compra);

        if (!(idCompra > 0)) {
            return res.send({ ok: false, msg: "Compra inválida." });
        }

        try {
            await new CompraModel().excluir(idCompra);

            res.send({
                ok: true,
                msg: "Compra nº " + idCompra + " excluída!"
            });
        }
        catch (erro) {
            responderErro(res, erro, "Erro ao excluir a compra.");
        }
    }

    // POST /compras/registrar-lote
    async registrarLote(req, res) {

        let idCompra = parseInt(req.body.id_compra);
        let recebidos = req.body.itens;

        if (!(idCompra > 0)) {
            return res.send({ ok: false, msg: "Compra inválida." });
        }

        if (!Array.isArray(recebidos) || recebidos.length == 0) {
            return res.send({
                ok: false,
                msg: "Informe a validade e o preço de venda " +
                    "de cada produto."
            });
        }

        let hoje = hojeISO();
        let lotes = [];

        for (let i = 0; i < recebidos.length; i++) {

            let it = recebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idProduto = parseInt(it.id_produto);
            let validade = String(it.data_validade || "");
            let preco = Number(it.preco_venda);

            if (!(idProduto > 0)) {
                return res.send({
                    ok: false,
                    msg: n + "produto inválido."
                });
            }

            if (!/^\d{4}-\d{2}-\d{2}$/.test(validade)) {
                return res.send({
                    ok: false,
                    msg: n + "informe a validade."
                });
            }

            // texto AAAA-MM-DD pode ser comparado direto
            if (validade < hoje) {
                return res.send({
                    ok: false,
                    msg: n + "a validade não pode ser " +
                        "anterior a hoje."
                });
            }

            if (!(preco > 0)) {
                return res.send({
                    ok: false,
                    msg: n + "o preço de venda deve ser " +
                        "maior que zero."
                });
            }

            lotes.push({
                id_produto: idProduto,
                data_validade: validade,
                preco_venda: Math.round(preco * 100) / 100
            });
        }

        try {
            await new CompraModel().registrarLote(idCompra, lotes);

            res.send({
                ok: true,
                msg: "Lote " + CompraModel.numeroLote(idCompra) +
                    " registrado! Estoque e preços atualizados."
            });
        }
        catch (erro) {
            responderErro(res, erro, "Erro ao registrar o lote.");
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

        let compra = await new CompraModel().obter(id);

        if (compra == null) {
            return res.send({
                ok: false,
                msg: "Compra não encontrada."
            });
        }

        let itens = await compra.listarItens(id);

        res.send({
            ok: true,
            compra: {
                id_compra: compra.id_compra,
                id_fornecedor: compra.id_fornecedor,
                status: compra.status,
                numero_lote: CompraModel.numeroLote(id)
            },
            itens: itens
        });
    }
}

module.exports = compraController;
