// Tela Definir Promoção
// - filtra os lotes por "vencem em até X dias"
// - calcula o preço promocional pelo % (automático)
//   e deixa alterar à mão em cada lote
// - valida tudo em JavaScript antes de enviar

document.addEventListener("DOMContentLoaded", function () {

    // ---------- elementos ----------
    let txtDescricao = document.getElementById("descricao");
    let txtPercentual = document.getElementById("percentual");
    let txtInicio = document.getElementById("dataInicio");
    let txtFim = document.getElementById("dataFim");
    let erroFim = document.getElementById("erroFim");
    let txtDias = document.getElementById("filtroDias");
    let chkTodos = document.getElementById("mostrarTodos");
    let linhaSemLotes = document.getElementById("linhaSemLotes");
    let lblSelecionados =
        document.getElementById("qtdSelecionados");
    let caixaMensagem = document.getElementById("mensagemPromo");
    let erroGravar = document.getElementById("erroGravar");
    let btnConfirmar = document.getElementById("btnConfirmar");

    let modalResumo = new bootstrap.Modal(
        document.getElementById("modalResumo"));
    let modalEncerrar = new bootstrap.Modal(
        document.getElementById("modalEncerrar"));
    let modalLotes = new bootstrap.Modal(
        document.getElementById("modalLotes"));

    let hoje = txtInicio.dataset.hoje;
    let linhas = document.querySelectorAll(".linha-lote");

    // ---------- apoio ----------
    function moeda(valor) {
        return Number(valor).toLocaleString("pt-BR", {
            style: "currency", currency: "BRL"
        });
    }

    function dataBR(iso) {
        let p = iso.split("-");
        return p[2] + "/" + p[1] + "/" + p[0];
    }

    function marcar(campo, valido) {
        if (valido) {
            campo.classList.remove("is-invalid");
        } else {
            campo.classList.add("is-invalid");
        }
        return valido;
    }

    function celula(texto, classe) {
        let td = document.createElement("td");
        td.textContent = texto;
        if (classe) {
            td.className = classe;
        }
        return td;
    }

    function mostrarMensagem(texto, sucesso) {
        caixaMensagem.textContent = texto;
        caixaMensagem.className = sucesso
            ? "alert alert-success"
            : "alert alert-danger";
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function percentualAtual() {
        let p = Number(txtPercentual.value);
        return (p > 0 && p < 100) ? p : 0;
    }

    // preço pelo % (arredondado em centavos)
    function precoPeloPercentual(preco) {
        let p = percentualAtual();
        if (p == 0) {
            return "";
        }
        return (Math.round(preco * (1 - p / 100) * 100)
                / 100).toFixed(2);
    }

    // ---------- cada linha de lote ----------
    function campos(tr) {
        return {
            chk: tr.querySelector(".chkLote"),
            qtd: tr.querySelector(".txtQtd"),
            preco: tr.querySelector(".txtPreco"),
            erroPreco: tr.querySelector(".erroPreco"),
            desconto: tr.querySelector(".lblDesconto"),
            precoNormal: Number(tr.dataset.preco),
            estoque: Number(tr.dataset.estoque)
        };
    }

    function atualizarDesconto(tr) {
        let c = campos(tr);
        let pp = Number(c.preco.value);

        if (c.chk.checked && pp > 0 && c.precoNormal > 0) {
            let d = (1 - pp / c.precoNormal) * 100;
            c.desconto.textContent =
                (Math.round(d * 10) / 10).toLocaleString("pt-BR")
                + "%";
        } else {
            c.desconto.textContent = "-";
        }
    }

    function aplicarPercentual(tr, forcar) {
        let c = campos(tr);
        // preço digitado à mão fica, a não ser que
        // o usuário peça para recalcular
        if (!forcar && tr.dataset.manual == "1") {
            return;
        }
        c.preco.value = precoPeloPercentual(c.precoNormal);
        tr.dataset.manual = "0";
        atualizarDesconto(tr);
    }

    function contarSelecionados() {
        let total = 0;
        linhas.forEach(function (tr) {
            if (campos(tr).chk.checked) {
                total++;
            }
        });
        lblSelecionados.textContent = total;
    }

    linhas.forEach(function (tr) {
        let c = campos(tr);

        c.chk.addEventListener("change", function () {
            c.qtd.disabled = !c.chk.checked;
            c.preco.disabled = !c.chk.checked;

            if (c.chk.checked) {
                tr.classList.add("linha-selecionada");
                if (c.preco.value == "") {
                    aplicarPercentual(tr, true);
                }
            } else {
                tr.classList.remove("linha-selecionada");
                c.qtd.classList.remove("is-invalid");
                c.preco.classList.remove("is-invalid");
                c.erroPreco.classList.add("d-none");
            }
            atualizarDesconto(tr);
            contarSelecionados();
        });

        c.preco.addEventListener("input", function () {
            tr.dataset.manual = "1";
            c.preco.classList.remove("is-invalid");
            c.erroPreco.classList.add("d-none");
            atualizarDesconto(tr);
        });

        c.qtd.addEventListener("input", function () {
            c.qtd.classList.remove("is-invalid");
        });
    });

    // ---------- filtro de dias ----------
    function filtrar() {
        let dias = parseInt(txtDias.value);
        if (isNaN(dias) || dias < 0) {
            dias = 0;
        }
        txtDias.disabled = chkTodos.checked;

        let visiveis = 0;

        linhas.forEach(function (tr) {
            let mostra = chkTodos.checked
                || Number(tr.dataset.dias) <= dias
                || campos(tr).chk.checked; // selecionado fica
            tr.classList.toggle("d-none", !mostra);
            if (mostra) {
                visiveis++;
            }
        });

        linhaSemLotes.classList.toggle("d-none", visiveis > 0);
    }

    txtDias.addEventListener("input", filtrar);
    chkTodos.addEventListener("change", filtrar);

    // ---------- % e datas ----------
    txtPercentual.addEventListener("input", function () {
        txtPercentual.classList.remove("is-invalid");
        linhas.forEach(function (tr) {
            if (campos(tr).chk.checked) {
                aplicarPercentual(tr, false);
            }
        });
    });

    document.getElementById("btnRecalcular")
        .addEventListener("click", function () {
            linhas.forEach(function (tr) {
                if (campos(tr).chk.checked) {
                    aplicarPercentual(tr, true);
                }
            });
        });

    txtInicio.addEventListener("change", function () {
        txtInicio.classList.remove("is-invalid");
        // o fim não pode ser antes do início
        txtFim.min = txtInicio.value || hoje;
    });

    txtFim.addEventListener("change", function () {
        txtFim.classList.remove("is-invalid");
    });

    txtDescricao.addEventListener("input", function () {
        txtDescricao.classList.remove("is-invalid");
    });

    // ---------- limpar ----------
    document.getElementById("btnLimpar")
        .addEventListener("click", function () {
            txtDescricao.value = "";
            txtPercentual.value = "";
            txtInicio.value = hoje;
            txtFim.value = "";
            linhas.forEach(function (tr) {
                let c = campos(tr);
                if (c.chk.checked) {
                    c.chk.checked = false;
                    c.chk.dispatchEvent(new Event("change"));
                }
                c.qtd.value = c.estoque;
                c.preco.value = "";
                tr.dataset.manual = "0";
            });
            filtrar();
            caixaMensagem.classList.add("d-none");
        });

    // ---------- validar e montar os dados ----------
    function montarDados() {

        let ok = true;
        let descricao = txtDescricao.value.trim();
        let p = Number(txtPercentual.value);
        let inicio = txtInicio.value;
        let fim = txtFim.value;

        ok = marcar(txtDescricao, descricao != "") && ok;
        ok = marcar(txtPercentual, p > 0 && p < 100) && ok;
        ok = marcar(txtInicio,
                    inicio != "" && inicio >= hoje) && ok;

        erroFim.textContent = "Igual ou depois do início.";
        ok = marcar(txtFim, fim != "" && fim >= inicio) && ok;

        let itens = [];
        let resumo = [];

        linhas.forEach(function (tr) {
            let c = campos(tr);
            if (!c.chk.checked) {
                return;
            }

            let qtd = Number(c.qtd.value);
            let pp = Number(c.preco.value);

            // regra 1
            let qtdOk = Number.isInteger(qtd)
                && qtd >= 1 && qtd <= c.estoque;
            ok = marcar(c.qtd, qtdOk) && ok;

            // preço > 0 e < preço normal
            let precoOk = pp > 0 && pp < c.precoNormal;
            marcar(c.preco, precoOk);
            c.erroPreco.classList.toggle("d-none", precoOk);
            ok = precoOk && ok;

            // regra 3: fim não passa da validade do lote
            if (fim != "" && fim > tr.dataset.validade) {
                erroFim.textContent =
                    "O lote " + tr.dataset.lote + " (" +
                    tr.dataset.nome + ") vence em " +
                    tr.dataset.validadebr + ".";
                marcar(txtFim, false);
                ok = false;
            }

            itens.push({
                id_lote: parseInt(tr.dataset.id),
                quantidade: qtd,
                preco_promocional: pp
            });

            resumo.push({
                nome: tr.dataset.nome,
                lote: tr.dataset.lote,
                qtd: qtd,
                de: c.precoNormal,
                por: pp
            });
        });

        if (itens.length == 0) {
            mostrarMensagem(
                "Selecione pelo menos um lote.", false);
            return null;
        }

        if (!ok) {
            mostrarMensagem(
                "Corrija os campos marcados em vermelho.",
                false);
            return null;
        }

        caixaMensagem.classList.add("d-none");

        return {
            dados: {
                descricao: descricao,
                percentual: p,
                data_inicio: inicio,
                data_fim: fim,
                itens: itens
            },
            resumo: resumo
        };
    }

    // ---------- revisar: mostra o resumo ----------
    let dadosParaGravar = null;

    document.getElementById("btnRevisar")
        .addEventListener("click", function () {

            let montado = montarDados();
            if (montado == null) {
                return;
            }
            dadosParaGravar = montado.dados;

            document.getElementById("resumoDescricao")
                .textContent = montado.dados.descricao;
            document.getElementById("resumoPercentual")
                .textContent = montado.dados.percentual
                    .toLocaleString("pt-BR") + "%";
            document.getElementById("resumoPeriodo")
                .textContent = dataBR(montado.dados.data_inicio)
                    + " a " + dataBR(montado.dados.data_fim);

            let corpo = document.getElementById("resumoItens");
            corpo.innerHTML = "";

            montado.resumo.forEach(function (r) {
                let tr = document.createElement("tr");
                let d = (1 - r.por / r.de) * 100;
                tr.appendChild(celula(r.nome));
                tr.appendChild(celula(r.lote));
                tr.appendChild(celula(r.qtd, "text-end"));
                tr.appendChild(celula(moeda(r.de), "text-end"));
                tr.appendChild(celula(moeda(r.por),
                                      "text-end fw-bold"));
                tr.appendChild(celula(
                    (Math.round(d * 10) / 10)
                        .toLocaleString("pt-BR") + "%",
                    "text-end"));
                corpo.appendChild(tr);
            });

            erroGravar.classList.add("d-none");
            btnConfirmar.disabled = false;
            modalResumo.show();
        });

    // ---------- confirmar: grava ----------
    function tratarResposta(r) {
        if (r.status == 401) {
            window.location.href = "/login";
            return null;
        }
        return r.json();
    }

    btnConfirmar.addEventListener("click", function () {

        btnConfirmar.disabled = true;

        fetch("/promocoes/gravar", {
            method: "POST",
            body: JSON.stringify(dadosParaGravar),
            headers: { "Content-Type": "application/json" }
        })
        .then(tratarResposta)
        .then(function (r) {
            if (r == null) {
                return;
            }
            if (r.ok) {
                modalResumo.hide();
                mostrarMensagem(r.msg, true);
                setTimeout(function () {
                    window.location.href = "/promocoes";
                }, 1800);
            } else {
                erroGravar.textContent = r.msg;
                erroGravar.classList.remove("d-none");
                btnConfirmar.disabled = false;
            }
        })
        .catch(function () {
            erroGravar.textContent =
                "Não foi possível falar com o servidor.";
            erroGravar.classList.remove("d-none");
            btnConfirmar.disabled = false;
        });
    });

    // ---------- encerrar ----------
    let idEncerrar = 0;

    document.querySelectorAll(".btnEncerrar")
        .forEach(function (btn) {
            btn.addEventListener("click", function () {
                idEncerrar = parseInt(btn.dataset.id);
                document.getElementById("textoEncerrar")
                    .textContent = "Promoção nº " + idEncerrar +
                        " - " + btn.dataset.descricao +
                        ". Ela deixa de valer a partir de agora.";
                modalEncerrar.show();
            });
        });

    document.getElementById("btnConfirmarEncerrar")
        .addEventListener("click", function () {
            fetch("/promocoes/encerrar", {
                method: "POST",
                body: JSON.stringify({ id: idEncerrar }),
                headers: { "Content-Type": "application/json" }
            })
            .then(tratarResposta)
            .then(function (r) {
                if (r == null) {
                    return;
                }
                modalEncerrar.hide();
                mostrarMensagem(r.msg, r.ok);
                setTimeout(function () {
                    window.location.href = "/promocoes";
                }, 1500);
            });
        });

    // ---------- ver lotes de uma promoção ----------
    document.querySelectorAll(".btnVerLotes")
        .forEach(function (btn) {
            btn.addEventListener("click", function () {
                let id = btn.dataset.id;

                fetch("/promocoes/itens/" + id)
                .then(tratarResposta)
                .then(function (r) {
                    if (r == null || !r.ok) {
                        return;
                    }

                    document.getElementById("numeroPromoModal")
                        .textContent = id;

                    let corpo =
                        document.getElementById("corpoLotesPromo");
                    corpo.innerHTML = "";

                    r.itens.forEach(function (it) {
                        let tr = document.createElement("tr");
                        tr.appendChild(celula(it.nome_produto));
                        tr.appendChild(celula(it.numero_lote));
                        tr.appendChild(celula(it.data_validade));
                        tr.appendChild(celula(it.quantidade,
                                              "text-end"));
                        tr.appendChild(celula(
                            moeda(it.preco_normal), "text-end"));
                        tr.appendChild(celula(
                            moeda(it.preco_promocional),
                            "text-end fw-bold"));
                        tr.appendChild(celula(
                            it.desconto_real
                                .toLocaleString("pt-BR") + "%",
                            "text-end"));
                        corpo.appendChild(tr);
                    });

                    modalLotes.show();
                });
            });
        });

    // ---------- veio do relatório com ?lote=ID ----------
    if (window.LOTE_SELECIONADO > 0) {
        linhas.forEach(function (tr) {
            if (parseInt(tr.dataset.id) ==
                window.LOTE_SELECIONADO) {
                let c = campos(tr);
                c.chk.checked = true;
                c.chk.dispatchEvent(new Event("change"));
                tr.scrollIntoView({ block: "center" });
            }
        });
    }

    filtrar();
    contarSelecionados();
});
