const PromocaoModel = require("../models/promocaoModel");
const ItemPromocaoModel = require("../models/itemPromocaoModel");

// Data de hoje no formato do banco (AAAA-MM-DD),
// no fuso do computador que roda o servidor
function hojeISO() {
    let d = new Date();
    let ano = d.getFullYear();
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

function dataValida(texto) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(texto));
}

class promocaoController {

    // GET /promocoes
    // GET /promocoes?lote=ID  (vem do relatório de
    //                          lotes a vencer)
    async promocaoView(req, res) {

        let hoje = hojeISO();
        let promo = new PromocaoModel();

        let lotes = await promo.listarLotesDisponiveis(hoje);
        let promocoes = await promo.listarPromocoes(hoje);

        let loteSelecionado = parseInt(req.query.lote) || 0;

        res.render("promocoes/promocao", {
            lotes,
            promocoes,
            hoje,
            loteSelecionado
        });
    }

    // POST /promocoes/gravar  (JSON)
    // { descricao, percentual, data_inicio, data_fim,
    //   itens: [ { id_lote, quantidade,
    //              preco_promocional } ] }
    async gravar(req, res) {

        let hoje = hojeISO();

        let descricao = String(req.body.descricao || "")
            .trim();
        let percentual = Number(req.body.percentual);
        let inicio = String(req.body.data_inicio || "");
        let fim = String(req.body.data_fim || "");
        let itensRecebidos = req.body.itens;

        if (descricao == "" || descricao.length > 200) {
            return res.send({ ok: false,
                msg: "Informe a descrição da promoção " +
                     "(até 200 caracteres)." });
        }

        // menor que 100: com 100% o preço seria zero
        if (!(percentual > 0 && percentual < 100)) {
            return res.send({ ok: false,
                msg: "O desconto deve ser maior que 0% " +
                     "e menor que 100%." });
        }

        // regra 2
        if (!dataValida(inicio) || inicio < hoje) {
            return res.send({ ok: false,
                msg: "A data de início deve ser hoje " +
                     "ou uma data futura." });
        }

        if (!dataValida(fim) || fim < inicio) {
            return res.send({ ok: false,
                msg: "A data de fim deve ser igual ou " +
                     "depois da data de início." });
        }

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({ ok: false,
                msg: "Selecione pelo menos um lote." });
        }

        let itens = [];
        let lotesUsados = [];

        for (let i = 0; i < itensRecebidos.length; i++) {

            let it = itensRecebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idLote = parseInt(it.id_lote);
            let qtd = Number(it.quantidade);
            let preco = Number(it.preco_promocional);

            if (!(idLote > 0)) {
                return res.send({ ok: false,
                    msg: n + "lote inválido." });
            }

            if (lotesUsados.includes(idLote)) {
                return res.send({ ok: false,
                    msg: n + "lote repetido." });
            }
            lotesUsados.push(idLote);

            // regra 1 (o máximo é conferido no model)
            if (!Number.isInteger(qtd) || qtd < 1) {
                return res.send({ ok: false,
                    msg: n + "a quantidade deve ser um " +
                         "número inteiro de 1 até o " +
                         "estoque do lote." });
            }

            if (!(preco > 0)) {
                return res.send({ ok: false,
                    msg: n + "o preço promocional deve " +
                         "ser maior que zero." });
            }

            itens.push(new ItemPromocaoModel(
                idLote, 0, "", "", "", qtd, 0,
                Math.round(preco * 100) / 100
            ));
        }

        let promo = new PromocaoModel(
            0, descricao,
            Math.round(percentual * 100) / 100,
            inicio, fim, itens
        );

        try {
            let id = await promo.gravar(hoje);

            res.send({
                ok: true,
                msg: "Promoção nº " + id + " criada com " +
                     itens.length + " lote(s)!"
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

            console.error(erro);
            res.send({
                ok: false,
                msg: "Erro ao gravar a promoção. " +
                     "Nada foi gravado."
            });
        }

    // POST /promocoes/encerrar  (JSON { id })
    async encerrar(req, res) {

        let id = parseInt(req.body.id);

        if (!(id > 0)) {
            return res.send({ ok: false,
                msg: "Promoção inválida." });
        }

        let promo = new PromocaoModel();
        let ok = await promo.encerrar(id);

        res.send({
            ok: ok,
            msg: ok
                ? "Promoção nº " + id + " encerrada."
                : "Esta promoção já estava encerrada."
        });
    }

    // GET /promocoes/itens/:id  (JSON)
    async itens(req, res) {

        let id = parseInt(req.params.id);

        if (!(id > 0)) {
            return res.send({ ok: false,
                msg: "Promoção inválida." });
        }

        let promo = new PromocaoModel();
        let itens = await promo.listarItens(id);

        res.send({ ok: true, itens: itens });
    }

    async atualizarPromo(req, res) {
    let ok = false;
    let msg = "";
    try {
        const { id_promocao, descricao, percentual_desconto, ativo } = req.body;

        if (id_promocao && percentual_desconto && (ativo === "S" || ativo === "N")) {
            let promo = new Promocao();
            promo.id_promocao = id_promocao;
            promo.descricao = descricao;
            promo.percentual_desconto = percentual_desconto;
            promo.ativa = ativo;

            if (await promo.alterar()) {
                // recalcula o preço promocional dos itens com o novo desconto
                let item = new itens_promocao();
                ok = await item.recalcularValor(id_promocao, percentual_desconto);
            }
            if (!ok) msg = "Erro ao atualizar promoção.";
        } else {
            msg = "Preencha todos os campos corretamente.";
        }
    } catch (erro) {
        console.log(erro);
        msg = "Erro interno ao atualizar.";
    }
    res.send({ ok, msg });
}

}
}
module.exports = promocaoController;
