const DescarteModel = require("../models/descarteModel");
const ItemDescarteModel = require("../models/itemDescarteModel");
const DevolucaoModel = require("../models/DevolucaoModel");

// Data de hoje (AAAA-MM-DD) no fuso do servidor Node
function hojeISO() {
    let d = new Date();
    let ano = d.getFullYear();
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

class descarteController {

    // GET /descartes   (tela Descarte / Devolução)
    async descarteView(req, res) {

        let descarte = new DescarteModel();
        let devolucao = new DevolucaoModel();

        let lotes = await descarte.listarLotesComEstoque(
            hojeISO()
        );
        let descartes = await descarte.listarDescartes();
        let pedidos = await devolucao.listarPedidosDevolviveis();
        let devolucoes = await devolucao.listarDevolucoes();

        res.render("descartes/descarte", {
            lotes,
            descartes,
            pedidos,
            devolucoes,
            motivos: ItemDescarteModel.MOTIVOS,
            loteSelecionado: parseInt(req.query.lote) || 0,
            aba: req.query.aba == "devolucao" ? "devolucao" : "descarte"
        });
    }

    // POST /descartes/gravar
    async gravar(req, res) {

        let itensRecebidos = req.body.itens;

        if (!Array.isArray(itensRecebidos)
            || itensRecebidos.length == 0) {
            return res.send({
                ok: false,
                msg: "Adicione pelo menos um lote " +
                    "ao descarte."
            });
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
                return res.send({
                    ok: false,
                    msg: n + "selecione o lote."
                });
            }

            if (lotesUsados.includes(idLote)) {
                return res.send({
                    ok: false,
                    msg: n + "o mesmo lote foi " +
                        "adicionado duas vezes."
                });
            }
            lotesUsados.push(idLote);

            if (!Number.isInteger(qtd) || qtd < 1) {
                return res.send({
                    ok: false,
                    msg: n + "a quantidade deve ser um " +
                        "número inteiro maior que zero."
                });
            }

            if (!ItemDescarteModel.MOTIVOS.includes(motivo)) {
                return res.send({
                    ok: false,
                    msg: n + "selecione o motivo."
                });
            }

            // a observação só vale para o motivo "Outro"
            if (motivo != "Outro") {
                obs = "";
            }

            if (motivo == "Outro" && obs == "") {
                return res.send({
                    ok: false,
                    msg: n + "informe a observação " +
                        "quando o motivo for Outro."
                });
            }

            if (obs.length > 255) {
                return res.send({
                    ok: false,
                    msg: n + "a observação pode ter " +
                        "até 255 caracteres."
                });
            }

            itens.push(new ItemDescarteModel(
                idLote, 0, "", "", "", qtd,
                motivo, obs, null
            ));
        }

        let idFuncionario = req.session.funcionario.id_pessoa;

        let descarte = new DescarteModel(
            0, idFuncionario, "", itens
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

            console.log(erro);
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
            return res.send({
                ok: false,
                msg: "Descarte inválido."
            });
        }

        let descarte = new DescarteModel();
        let itens = await descarte.listarItens(id);

        res.send({ ok: true, itens: itens });
    }
}

module.exports = descarteController;
