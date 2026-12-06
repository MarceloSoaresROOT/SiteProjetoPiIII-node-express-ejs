const DescarteModel = require("../models/descarteModel");
const ItemDescarteModel = require("../models/itemDescarteModel");

// Data de hoje (AAAA-MM-DD) no fuso do servidor Node
function hojeISO() {
    let d = new Date();
    let ano = d.getFullYear();
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

class descarteController {

    // GET /descartes
    // GET /descartes?lote=ID  (vem do relatório
    //                          Situação dos lotes)
    async descarteView(req, res) {

        let descarte = new DescarteModel();

        let lotes = await descarte.listarLotesComEstoque(
            hojeISO()
        );
        let descartes = await descarte.listarDescartes();

        res.render("descartes/descarte", {
            lotes,
            descartes,
            motivos: ItemDescarteModel.MOTIVOS,
            loteSelecionado: parseInt(req.query.lote) || 0
        });
    }

    // POST /descartes/gravar  (JSON)
    // { observacao_geral, itens: [ { id_lote,
    //   quantidade, motivo, observacao } ] }
    async gravar(req, res) {

        let obsGeral = String(req.body.observacao_geral || "")
            .trim();
        let itensRecebidos = req.body.itens;

        if (obsGeral.length > 255) {
            return res.send({ ok: false,
                msg: "A observação geral pode ter " +
                     "até 255 caracteres." });
        }

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({ ok: false,
                msg: "Adicione pelo menos um lote " +
                     "ao descarte." });
        }

        let itens = [];
        let lotesUsados = [];

        for (let i = 0; i < itensRecebidos.length; i++) {

            let it = itensRecebidos[i];
            let n = "Item " + (i + 1) + ": ";

            let idLote = parseInt(it.id_lote);
            let qtd = Number(it.quantidade);
            let motivo = String(it.motivo || "");
            let obs = String(it.observacao || "").trim();

            if (!(idLote > 0)) {
                return res.send({ ok: false,
                    msg: n + "selecione o lote." });
            }

            if (lotesUsados.includes(idLote)) {
                return res.send({ ok: false,
                    msg: n + "o mesmo lote foi " +
                         "adicionado duas vezes." });
            }
            lotesUsados.push(idLote);

            // regra 6 (o máximo é conferido no model)
            if (!Number.isInteger(qtd) || qtd < 1) {
                return res.send({ ok: false,
                    msg: n + "a quantidade deve ser um " +
                         "número inteiro maior que zero." });
            }

            // regra 3: lista fixa de motivos
            if (!ItemDescarteModel.MOTIVOS.includes(motivo)) {
                return res.send({ ok: false,
                    msg: n + "selecione o motivo." });
            }

            // regra 4
            if (motivo == "Outro" && obs == "") {
                return res.send({ ok: false,
                    msg: n + "informe a observação " +
                         "quando o motivo for Outro." });
            }

            if (obs.length > 255) {
                return res.send({ ok: false,
                    msg: n + "a observação pode ter " +
                         "até 255 caracteres." });
            }

            itens.push(new ItemDescarteModel(
                idLote, 0, "", "", "", qtd,
                motivo, obs, null
            ));
        }

        // regra 8: funcionário logado
        let idFuncionario = req.session.funcionario.id_pessoa;

        let descarte = new DescarteModel(
            0, idFuncionario, obsGeral, itens
        );

        try {
            let id = await descarte.gravar();

            res.send({
                ok: true,
                msg: "Descarte nº " + id + " registrado! " +
                     "Estoque atualizado."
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
                msg: "Erro ao gravar o descarte. " +
                     "Nada foi gravado."
            });
        }
    }

    // GET /descartes/itens/:id  (JSON)
    async itens(req, res) {

        let id = parseInt(req.params.id);

        if (!(id > 0)) {
            return res.send({ ok: false,
                msg: "Descarte inválido." });
        }

        let descarte = new DescarteModel();
        let itens = await descarte.listarItens(id);

        res.send({ ok: true, itens: itens });
    }
}

module.exports = descarteController;
