const PromocaoModel = require("../models/promocaoModel");
const ItemPromocaoModel = require("../models/itemPromocaoModel");

// Data de hoje no formato do banco, no fuso do computador que roda o servidor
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
    async promocaoView(req, res) {

        let hoje = hojeISO();
        let promo = new PromocaoModel();

        let lotes = await promo.listarLotesDisponiveis(hoje);
        let promocoes = await promo.listarPromocoes(hoje);

        let loteSelecionado = parseInt(req.query.lote) || 0;

        // filtro inicial: lotes que vencem nos próximos 7 dias
        let ate = new Date();
        ate.setDate(ate.getDate() + 7);
        let ateSugerido = ate.getFullYear() + "-" +
            String(ate.getMonth() + 1).padStart(2, "0") + "-" +
            String(ate.getDate()).padStart(2, "0");

        res.render("promocoes/promocao", {
            lotes,
            promocoes,
            hoje,
            ateSugerido,
            loteSelecionado
        });
    }

    // POST /promocoes/gravar
    async gravar(req, res) {

        let hoje = hojeISO();

        let descricao = String(req.body.descricao || "")
            .trim();
        let inicio = String(req.body.data_inicio || "");
        let fim = String(req.body.data_fim || "");
        let itensRecebidos = req.body.itens;

        // descrição é opcional (até 200 caracteres)
        if (descricao.length > 200) {
            return res.send({
                ok: false,
                msg: "A descrição pode ter até " +
                    "200 caracteres."
            });
        }

        // sem descrição: usa o período (ex.: "Promoção de 10/12/2026 a 13/12/2026")
        if (descricao == "" && dataValida(inicio) && dataValida(fim)) {
            descricao = "Promoção de " +
                inicio.split("-").reverse().join("/") + " a " +
                fim.split("-").reverse().join("/");
        }

        if (!dataValida(inicio) || inicio < hoje) {
            return res.send({
                ok: false,
                msg: "A data de início deve ser hoje " +
                    "ou uma data futura."
            });
        }

        if (!dataValida(fim) || fim < inicio) {
            return res.send({
                ok: false,
                msg: "A data de fim deve ser igual ou " +
                    "depois da data de início."
            });
        }

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({
                ok: false,
                msg: "Selecione pelo menos um lote."
            });
        }

        let itens = [];
        let lotesUsados = [];
        let maiorPercentual = 0;

        for (let i = 0; i < itensRecebidos.length; i++) {

            let it = itensRecebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idLote = parseInt(it.id_lote);
            let qtd = Number(it.quantidade);
            let percentual = Number(it.percentual);

            if (!(idLote > 0)) {
                return res.send({
                    ok: false,
                    msg: n + "lote inválido."
                });
            }

            if (lotesUsados.includes(idLote)) {
                return res.send({
                    ok: false,
                    msg: n + "lote repetido."
                });
            }
            lotesUsados.push(idLote);

            if (!Number.isInteger(qtd) || qtd < 1) {
                return res.send({
                    ok: false,
                    msg: n + "a quantidade deve ser um " +
                        "número inteiro de 1 até o " +
                        "estoque do lote."
                });
            }

            // com 100% o preço seria zero
            if (!(percentual >= 1 && percentual <= 99)) {
                return res.send({
                    ok: false,
                    msg: n + "o desconto deve ser de " +
                        "1% a 99%."
                });
            }

            percentual = Math.round(percentual * 100) / 100;
            if (percentual > maiorPercentual) {
                maiorPercentual = percentual;
            }

            let item = new ItemPromocaoModel(
                idLote, 0, "", "", "", qtd, 0, 0
            );
            item.percentual = percentual;
            itens.push(item);
        }

        // tb_promocao guarda o maior %
        let percentual = maiorPercentual;

        let promo = new PromocaoModel(
            0, descricao, percentual,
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

            console.log(erro);
            res.send({
                ok: false,
                msg: "Erro ao gravar a promoção. " +
                    "Nada foi gravado."
            });
        }
    }

    // POST /promocoes/encerrar  (JSON { id })
    async encerrar(req, res) {

        let id = parseInt(req.body.id);

        if (!(id > 0)) {
            return res.send({
                ok: false,
                msg: "Promoção inválida."
            });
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
            return res.send({
                ok: false,
                msg: "Promoção inválida."
            });
        }

        let promo = new PromocaoModel();
        let itens = await promo.listarItens(id);

        res.send({ ok: true, itens: itens });
    }
}

module.exports = promocaoController;