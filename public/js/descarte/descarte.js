// Tela Descarte / Devolução - parte do DESCARTE

document.addEventListener("DOMContentLoaded", function () {

    // elementos
    let selLote = document.getElementById("lote");
    let blocoProdutos = document.getElementById("blocoProdutosLote");
    let corpoProdutos = document.getElementById("corpoProdutosLote");
    let erroProdutos = document.getElementById("erroProdutosLote");

    let corpoItens = document.getElementById("corpoItens");
    let lblTotal = document.getElementById("totalPrejuizo");
    let avisoSemCusto = document.getElementById("avisoSemCusto");
    let btnAdicionar = document.getElementById("btnAdicionarItem");
    let btnFinalizar = document.getElementById("btnFinalizar");
    let btnConfirmar = document.getElementById("btnConfirmar");
    let caixaMensagem =
        document.getElementById("mensagemDescarte");
    let erroGravar = document.getElementById("erroGravar");

    let modalResumo = new bootstrap.Modal(
        document.getElementById("modalResumo"));
    let modalCancelar = new bootstrap.Modal(
        document.getElementById("modalCancelar"));
    let modalItens = new bootstrap.Modal(
        document.getElementById("modalItens"));

    // uma linha por produto de cada lote (só com estoque)
    let lotes = window.LOTES || [];
    let motivos = window.MOTIVOS || [];
    let itens = [];

    // apoio
    function moeda(v) {
        return Number(v).toLocaleString("pt-BR", {
            style: "currency", currency: "BRL"
        });
    }

    function marcar(campo, valido) {
        campo.classList.toggle("is-invalid", !valido);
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

    // a mensagem continua aparecendo depois do reload
    let guardada = sessionStorage.getItem("msgDescarte");
    if (guardada != null) {
        sessionStorage.removeItem("msgDescarte");
        mostrarMensagem(guardada, true);
    }

    function situacao(l) {
        if (l.dias < 0) {
            return "VENCIDO";
        }
        if (l.dias == 0) {
            return "vence hoje";
        }
        if (l.dias == 9999) {
            return "sem validade";
        }
        return "vence em " + l.dias +
            (l.dias == 1 ? " dia" : " dias");
    }

    function prejuizoItem(it) {
        return it.custo == null
            ? null
            : Math.round(it.quantidade * it.custo * 100) / 100;
    }

    // agrupa os produtos por número de lote
    let grupos = [];

    lotes.forEach(function (l) {
        let g = grupos.find(function (x) {
            return x.numero == l.numero_lote;
        });
        if (!g) {
            g = {
                numero: l.numero_lote, produtos: [],
                vencidos: 0, menorDias: 9999
            };
            grupos.push(g);
        }
        g.produtos.push(l);
        if (l.dias < 0) {
            g.vencidos++;
        }
        g.menorDias = Math.min(g.menorDias, l.dias);
    });

    // vencidos primeiro, depois os que vencem antes
    grupos.sort(function (a, b) {
        return a.menorDias - b.menorDias;
    });

    // filtros do lote: situação e busca
    let selSituacao = document.getElementById("filtroSituacao");
    let txtBusca = document.getElementById("filtroBusca");
    let infoFiltro = document.getElementById("infoFiltroLote");

    // monta o <select> só com os lotes que passam no filtro
    function montarOpcoesLote() {
        let situacao = selSituacao.value;
        let busca = txtBusca.value.trim().toLowerCase();
        let atual = selLote.value;

        selLote.innerHTML = "";
        let op0 = document.createElement("option");
        op0.value = "";
        op0.textContent = "-- Selecione o lote --";
        selLote.appendChild(op0);

        let qtd = 0;

        grupos.forEach(function (g) {
            if (situacao == "vencidos" && g.vencidos == 0) {
                return;
            }
            if (situacao == "avencer" &&
                g.vencidos == g.produtos.length) {
                return;
            }
            if (busca != "") {
                let achou = g.numero.toLowerCase().indexOf(busca) >= 0 ||
                    g.produtos.some(function (l) {
                        return l.nome.toLowerCase().indexOf(busca) >= 0;
                    });
                if (!achou) {
                    return;
                }
            }

            let op = document.createElement("option");
            op.value = g.numero;
            op.textContent = "Lote " + g.numero + " · " +
                g.produtos.map(function (l) { return l.nome; }).join(", ") +
                (g.vencidos > 0
                    ? " · " + g.vencidos + " VENCIDO(S)"
                    : "");
            if (g.vencidos > 0) {
                op.className = "text-danger";
            }
            selLote.appendChild(op);
            qtd++;
        });

        // mantém o lote escolhido se ele ainda aparece
        selLote.value = atual;
        if (selLote.value != atual) {
            selLote.value = "";
            mostrarProdutosDoLote();
        }

        infoFiltro.textContent = qtd == 0
            ? "Nenhum lote com estoque nesse filtro."
            : qtd + " lote(s) com produtos em estoque. Vencidos primeiro.";
    }

    selSituacao.addEventListener("change", montarOpcoesLote);
    txtBusca.addEventListener("input", montarOpcoesLote);

    function buscarGrupo(numero) {
        return grupos.find(function (g) {
            return g.numero == numero;
        }) || null;
    }

    // lote escolhido: lista os produtos
    function mostrarProdutosDoLote() {

        corpoProdutos.innerHTML = "";
        erroProdutos.classList.add("d-none");

        let g = buscarGrupo(selLote.value);

        if (g == null) {
            blocoProdutos.classList.add("d-none");
            return;
        }

        g.produtos.forEach(function (l) {

            let tr = document.createElement("tr");
            tr.dataset.lote = l.id_lote;

            let jaNaLista = itens.some(function (it) {
                return it.id_lote == l.id_lote;
            });

            tr.appendChild(celula(l.nome + " - " + l.marca));

            let tdVal = celula(l.validade_br + " (" + situacao(l) + ")",
                l.dias < 0 ? "text-danger fw-semibold" : "");
            tr.appendChild(tdVal);
            tr.appendChild(celula(l.estoque, "text-end"));

            // quantidade
            let tdQtd = document.createElement("td");
            let inQtd = document.createElement("input");
            inQtd.type = "number";
            inQtd.min = "0";
            inQtd.max = l.estoque;
            inQtd.step = "1";
            inQtd.className = "form-control form-control-sm campoQtd";
            inQtd.setAttribute("aria-label", "Quantidade a descartar de " + l.nome);
            // lote vencido: já sugere descartar tudo
            if (l.dias < 0) {
                inQtd.value = l.estoque;
            }
            inQtd.disabled = jaNaLista;
            tdQtd.appendChild(inQtd);
            tr.appendChild(tdQtd);

            // motivo
            let tdMotivo = document.createElement("td");
            let selMotivo = document.createElement("select");
            selMotivo.className = "form-select form-select-sm campoMotivo";
            selMotivo.setAttribute("aria-label", "Motivo do descarte de " + l.nome);
            let op0 = document.createElement("option");
            op0.value = "";
            op0.textContent = "-- Motivo --";
            selMotivo.appendChild(op0);
            motivos.forEach(function (m) {
                let op = document.createElement("option");
                op.value = m;
                op.textContent = m;
                selMotivo.appendChild(op);
            });
            if (l.dias < 0) {
                selMotivo.value = "Vencido";
            }
            selMotivo.disabled = jaNaLista;
            tdMotivo.appendChild(selMotivo);
            tr.appendChild(tdMotivo);

            // observação (só para "Outro")
            let tdObs = document.createElement("td");
            let inObs = document.createElement("input");
            inObs.type = "text";
            inObs.maxLength = 255;
            inObs.className = "form-control form-control-sm campoObs d-none";
            inObs.placeholder = "Explique o motivo";
            inObs.setAttribute("aria-label", "Observação do descarte de " + l.nome);
            tdObs.appendChild(inObs);

            if (jaNaLista) {
                let aviso = document.createElement("span");
                aviso.className = "small text-muted";
                aviso.textContent = "já está na lista";
                tdObs.appendChild(aviso);
            }
            tr.appendChild(tdObs);

            selMotivo.addEventListener("change", function () {
                selMotivo.classList.remove("is-invalid");
                inObs.classList.toggle("d-none", selMotivo.value != "Outro");
            });
            inQtd.addEventListener("input", function () {
                inQtd.classList.remove("is-invalid");
            });
            inObs.addEventListener("input", function () {
                inObs.classList.remove("is-invalid");
            });

            corpoProdutos.appendChild(tr);
        });

        blocoProdutos.classList.remove("d-none");
    }

    selLote.addEventListener("change", mostrarProdutosDoLote);

    // tabela de itens
    function desenharItens() {

        corpoItens.innerHTML = "";
        let total = 0;
        let semCusto = false;

        if (itens.length == 0) {
            let tr = document.createElement("tr");
            let td = celula("Nenhum produto adicionado ainda.",
                "text-center text-muted py-4");
            td.colSpan = 8;
            tr.appendChild(td);
            corpoItens.appendChild(tr);
        }

        itens.forEach(function (it, i) {
            let tr = document.createElement("tr");
            let pj = prejuizoItem(it);

            tr.appendChild(celula(i + 1));
            tr.appendChild(celula(it.nome));
            tr.appendChild(celula(it.numero_lote));
            tr.appendChild(celula(it.validade_br,
                it.dias < 0 ? "text-danger" : ""));
            tr.appendChild(celula(it.quantidade, "text-end"));
            tr.appendChild(celula(it.motivo +
                (it.observacao ? " - " + it.observacao : "")));
            tr.appendChild(celula(
                pj == null ? "sem custo *" : moeda(pj),
                "text-end"));

            let tdBtn = celula("", "text-center");
            let btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-outline-danger btn-redondo";
            btn.title = "Remover";
            btn.setAttribute("aria-label", "Remover " + it.nome);
            btn.innerHTML = '<i class="bi bi-trash3" aria-hidden="true"></i>';
            btn.addEventListener("click", function () {
                itens.splice(i, 1);
                desenharItens();
                mostrarProdutosDoLote();
            });
            tdBtn.appendChild(btn);
            tr.appendChild(tdBtn);

            corpoItens.appendChild(tr);

            if (pj == null) {
                semCusto = true;
            } else {
                total += pj;
            }
        });

        lblTotal.textContent = moeda(total);
        avisoSemCusto.classList.toggle("d-none", !semCusto);
        btnFinalizar.disabled = itens.length == 0;
        return total;
    }

    // adicionar os produtos preenchidos
    btnAdicionar.addEventListener("click", function () {

        let linhas = corpoProdutos.querySelectorAll("tr");
        let novos = [];
        let ok = true;

        erroProdutos.classList.add("d-none");

        linhas.forEach(function (tr) {
            let inQtd = tr.querySelector(".campoQtd");
            let selMotivo = tr.querySelector(".campoMotivo");
            let inObs = tr.querySelector(".campoObs");

            if (inQtd.disabled || inQtd.value == "" || Number(inQtd.value) == 0) {
                inQtd.classList.remove("is-invalid");
                selMotivo.classList.remove("is-invalid");
                return; // produto que não vai ser descartado
            }

            let l = lotes.find(function (x) {
                return x.id_lote == tr.dataset.lote;
            });
            let qtd = Number(inQtd.value);
            let obs = inObs.value.trim();

            let linhaOk = true;
            linhaOk = marcar(inQtd, Number.isInteger(qtd)
                && qtd >= 1 && qtd <= l.estoque) && linhaOk;
            linhaOk = marcar(selMotivo, selMotivo.value != "") && linhaOk;
            linhaOk = marcar(inObs,
                selMotivo.value != "Outro" || obs != "") && linhaOk;

            if (!linhaOk) {
                ok = false;
                return;
            }

            novos.push({
                id_lote: l.id_lote,
                nome: l.nome,
                numero_lote: l.numero_lote,
                validade_br: l.validade_br,
                dias: l.dias,
                custo: l.custo,
                quantidade: qtd,
                motivo: selMotivo.value,
                observacao: selMotivo.value == "Outro" ? obs : ""
            });
        });

        if (!ok) {
            erroProdutos.textContent =
                "Confira a quantidade (de 1 até o estoque), o motivo e, " +
                'no motivo "Outro", a observação.';
            erroProdutos.classList.remove("d-none");
            return;
        }

        if (novos.length == 0) {
            erroProdutos.textContent =
                "Informe a quantidade de pelo menos um produto.";
            erroProdutos.classList.remove("d-none");
            return;
        }

        novos.forEach(function (n) {
            itens.push(n);
        });

        desenharItens();

        // limpa para o próximo lote
        selLote.value = "";
        mostrarProdutosDoLote();
    });

    // finalizar: resumo
    btnFinalizar.addEventListener("click", function () {

        if (itens.length == 0) {
            return;
        }

        let corpo = document.getElementById("resumoItens");
        corpo.innerHTML = "";
        let total = 0;

        itens.forEach(function (it) {
            let pj = prejuizoItem(it);
            let tr = document.createElement("tr");
            tr.appendChild(celula(it.nome));
            tr.appendChild(celula(it.numero_lote));
            tr.appendChild(celula(it.quantidade, "text-end"));
            tr.appendChild(celula(it.motivo));
            tr.appendChild(celula(
                pj == null ? "sem custo" : moeda(pj),
                "text-end"));
            corpo.appendChild(tr);
            total += pj == null ? 0 : pj;
        });

        document.getElementById("resumoTotal").textContent =
            moeda(total);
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

        let dados = {
            itens: itens.map(function (it) {
                return {
                    id_lote: it.id_lote,
                    quantidade: it.quantidade,
                    motivo: it.motivo,
                    observacao: it.observacao
                };
            })
        };

        fetch("/descartes/gravar", {
            method: "POST",
            body: JSON.stringify(dados),
            headers: { "Content-Type": "application/json" }
        })
            .then(tratarResposta)
            .then(function (r) {
                if (r == null) {
                    return;
                }
                if (r.ok) {
                    modalResumo.hide();
                    itens = [];
                    desenharItens();
                    sessionStorage.setItem("msgDescarte", r.msg);
                    window.location.href = "/descartes";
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

    // cancelar
    document.getElementById("btnCancelar")
        .addEventListener("click", function () {
            if (itens.length > 0) {
                modalCancelar.show();
            }
        });

    document.getElementById("btnConfirmarCancelar")
        .addEventListener("click", function () {
            itens = [];
            selLote.value = "";
            mostrarProdutosDoLote();
            desenharItens();
            modalCancelar.hide();
            mostrarMensagem(
                "Descarte cancelado. Nada foi gravado.", false);
        });

    // ver itens de um descarte
    document.querySelectorAll(".btnVerItens")
        .forEach(function (btn) {
            btn.addEventListener("click", function () {
                let id = btn.dataset.id;

                fetch("/descartes/itens/" + id)
                    .then(tratarResposta)
                    .then(function (r) {
                        if (r == null || !r.ok) {
                            return;
                        }

                        document.getElementById(
                            "numeroDescarteModal").textContent = id;

                        let corpo = document.getElementById(
                            "corpoItensDescarte");
                        corpo.innerHTML = "";

                        r.itens.forEach(function (it) {
                            let tr = document.createElement("tr");
                            tr.appendChild(celula(it.nome_produto));
                            tr.appendChild(celula(it.numero_lote));
                            tr.appendChild(celula(it.data_validade));
                            tr.appendChild(celula(it.quantidade,
                                "text-end"));
                            tr.appendChild(celula(it.motivo));
                            tr.appendChild(celula(
                                it.observacao || "-"));
                            tr.appendChild(celula(
                                it.custo_unitario == null
                                    ? "-" : moeda(it.custo_unitario),
                                "text-end"));
                            tr.appendChild(celula(
                                it.prejuizo == null
                                    ? "sem custo" : moeda(it.prejuizo),
                                "text-end"));
                            corpo.appendChild(tr);
                        });

                        modalItens.show();
                    });
            });
        });

    let loteInicial = lotes.find(function (l) {
        return l.id_lote == window.LOTE_SELECIONADO;
    });
    montarOpcoesLote();

    if (loteInicial) {
        selLote.value = loteInicial.numero_lote;
        mostrarProdutosDoLote();
        selLote.scrollIntoView({ block: "center" });
    }

    desenharItens();
});
