// Tela Definir Promoção

document.addEventListener("DOMContentLoaded", function () {

    // elementos
    let txtDescricao = document.getElementById("descricao");
    let txtInicio = document.getElementById("dataInicio");
    let txtFim = document.getElementById("dataFim");
    let erroFim = document.getElementById("erroFim");
    let dicaFim = document.getElementById("dicaFim");
    let txtDe = document.getElementById("validadeDe");
    let txtAte = document.getElementById("validadeAte");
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

    // apoio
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

    // preço com o % de desconto (arredondado em centavos)
    function precoComDesconto(preco, percentual) {
        return Math.round(preco * (1 - percentual / 100) * 100) / 100;
    }

    // cada linha de lote
    function campos(tr) {
        return {
            chk: tr.querySelector(".chkLote"),
            qtd: tr.querySelector(".txtQtd"),
            percentual: tr.querySelector(".txtPercentual"),
            erroPercentual: tr.querySelector(".erroPercentual"),
            precoPromo: tr.querySelector(".lblPrecoPromo"),
            precoNormal: Number(tr.dataset.preco),
            estoque: Number(tr.dataset.estoque)
        };
    }

    function percentualValido(p) {
        return p >= 1 && p <= 99;
    }

    // mostra o preço promocional calculado
    function atualizarPreco(tr) {
        let c = campos(tr);
        let p = Number(c.percentual.value);

        if (c.chk.checked && percentualValido(p)) {
            c.precoPromo.textContent =
                moeda(precoComDesconto(c.precoNormal, p));
        } else {
            c.precoPromo.textContent = "-";
        }
    }

    function selecionadas() {
        let lista = [];
        linhas.forEach(function (tr) {
            if (campos(tr).chk.checked) {
                lista.push(tr);
            }
        });
        return lista;
    }

    // data de fim: até o menor vencimento
    function ajustarFim() {
        let marcadas = selecionadas();
        lblSelecionados.textContent = marcadas.length;

        if (marcadas.length == 0) {
            txtFim.max = "";
            dicaFim.textContent =
                "Marque os lotes: o fim vai até o vencimento do lote que vence primeiro.";
            return;
        }

        let menor = marcadas[0];
        marcadas.forEach(function (tr) {
            if (tr.dataset.validade < menor.dataset.validade) {
                menor = tr;
            }
        });

        txtFim.max = menor.dataset.validade;
        if (txtFim.value == "" || txtFim.value > txtFim.max) {
            txtFim.value = txtFim.max;
        }
        txtFim.classList.remove("is-invalid");

        dicaFim.textContent = "Máximo: " + menor.dataset.validadebr +
            " (vencimento de " + menor.dataset.nome +
            ", lote " + menor.dataset.lote + ").";
    }

    linhas.forEach(function (tr) {
        let c = campos(tr);

        c.chk.addEventListener("change", function () {
            c.qtd.disabled = !c.chk.checked;
            c.percentual.disabled = !c.chk.checked;

            if (c.chk.checked) {
                tr.classList.add("linha-selecionada");
                c.percentual.focus();
            } else {
                tr.classList.remove("linha-selecionada");
                c.qtd.classList.remove("is-invalid");
                c.percentual.classList.remove("is-invalid");
                c.erroPercentual.classList.add("d-none");
            }
            atualizarPreco(tr);
            ajustarFim();
        });

        c.percentual.addEventListener("input", function () {
            c.percentual.classList.remove("is-invalid");
            c.erroPercentual.classList.add("d-none");
            atualizarPreco(tr);
        });

        c.qtd.addEventListener("input", function () {
            c.qtd.classList.remove("is-invalid");
        });
    });

    // filtro pelo período de validade
    function filtrar() {
        let de = txtDe.value || hoje;
        let ate = txtAte.value;

        let periodoOk = ate == "" || ate >= de;
        marcar(txtAte, periodoOk);

        let visiveis = 0;

        linhas.forEach(function (tr) {
            let v = tr.dataset.validade;
            let mostra = (v >= de && (ate == "" || v <= ate))
                || campos(tr).chk.checked; // marcado fica
            tr.classList.toggle("d-none", !mostra);
            if (mostra) {
                visiveis++;
            }
        });

        linhaSemLotes.classList.toggle("d-none", visiveis > 0);
    }

    txtDe.addEventListener("change", function () {
        txtAte.min = txtDe.value || hoje;
        filtrar();
    });
    txtAte.addEventListener("change", filtrar);

    // datas da promoção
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

    // limpar
    document.getElementById("btnLimpar")
        .addEventListener("click", function () {
            txtDescricao.value = "";
            txtInicio.value = hoje;
            txtFim.value = "";
            linhas.forEach(function (tr) {
                let c = campos(tr);
                if (c.chk.checked) {
                    c.chk.checked = false;
                    c.chk.dispatchEvent(new Event("change"));
                }
                c.qtd.value = c.estoque;
                c.percentual.value = "";
                atualizarPreco(tr);
            });
            ajustarFim();
            filtrar();
            caixaMensagem.classList.add("d-none");
        });

    // validar e montar os dados
    function montarDados() {

        let ok = true;
        let descricao = txtDescricao.value.trim();
        let inicio = txtInicio.value;
        let fim = txtFim.value;

        ok = marcar(txtInicio,
            inicio != "" && inicio >= hoje) && ok;

        erroFim.textContent = "Igual ou depois do início.";
        ok = marcar(txtFim, fim != "" && fim >= inicio) && ok;

        let itens = [];
        let resumo = [];

        selecionadas().forEach(function (tr) {
            let c = campos(tr);

            let qtd = Number(c.qtd.value);
            let p = Number(c.percentual.value);

            let qtdOk = Number.isInteger(qtd)
                && qtd >= 1 && qtd <= c.estoque;
            ok = marcar(c.qtd, qtdOk) && ok;

            // % de 1 a 99
            let pOk = percentualValido(p);
            marcar(c.percentual, pOk);
            c.erroPercentual.classList.toggle("d-none", pOk);
            ok = pOk && ok;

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
                percentual: p
            });

            resumo.push({
                nome: tr.dataset.nome,
                lote: tr.dataset.lote,
                qtd: qtd,
                de: c.precoNormal,
                por: precoComDesconto(c.precoNormal, p),
                percentual: p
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
                data_inicio: inicio,
                data_fim: fim,
                itens: itens
            },
            resumo: resumo
        };
    }

    // revisar: mostra o resumo
    let dadosParaGravar = null;

    document.getElementById("btnRevisar")
        .addEventListener("click", function () {

            let montado = montarDados();
            if (montado == null) {
                return;
            }
            dadosParaGravar = montado.dados;

            document.getElementById("resumoDescricao")
                .textContent = montado.dados.descricao ||
                "(sem descrição: usa o período)";
            document.getElementById("resumoPeriodo")
                .textContent = dataBR(montado.dados.data_inicio)
                + " a " + dataBR(montado.dados.data_fim);

            let corpo = document.getElementById("resumoItens");
            corpo.innerHTML = "";

            montado.resumo.forEach(function (r) {
                let tr = document.createElement("tr");
                tr.appendChild(celula(r.nome));
                tr.appendChild(celula(r.lote));
                tr.appendChild(celula(r.qtd, "text-end"));
                tr.appendChild(celula(moeda(r.de), "text-end"));
                tr.appendChild(celula(moeda(r.por),
                    "text-end fw-bold"));
                tr.appendChild(celula(
                    r.percentual.toLocaleString("pt-BR") + "%",
                    "text-end"));
                corpo.appendChild(tr);
            });

            erroGravar.classList.add("d-none");
            btnConfirmar.disabled = false;
            modalResumo.show();
        });

    // confirmar: grava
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

    // encerrar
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

    // ver lotes de uma promoção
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

    // veio do relatório com ?lote=ID
    if (window.LOTE_SELECIONADO > 0) {
        linhas.forEach(function (tr) {
            if (parseInt(tr.dataset.id) ==
                window.LOTE_SELECIONADO) {
                let c = campos(tr);
                c.chk.checked = true;
                c.chk.dispatchEvent(new Event("change"));
                // o lote fica visível mesmo fora do período
                filtrar();
                tr.scrollIntoView({ block: "center" });
            }
        });
    }

    filtrar();
    ajustarFim();
});
