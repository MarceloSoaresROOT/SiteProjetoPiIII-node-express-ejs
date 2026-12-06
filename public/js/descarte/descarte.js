// Tela Efetuar Descarte
// - escolhe o produto, depois o lote (vencidos primeiro)
// - motivo de lista fixa; observação obrigatória
//   quando o motivo for "Outro"
// - monta a lista de lotes e grava tudo de uma vez

document.addEventListener("DOMContentLoaded", function () {

    // ---------- elementos ----------
    let txtObsGeral = document.getElementById("observacaoGeral");
    let selProduto = document.getElementById("produto");
    let selLote = document.getElementById("lote");
    let txtQtd = document.getElementById("quantidade");
    let selMotivo = document.getElementById("motivo");
    let txtObs = document.getElementById("observacao");
    let marcaObs = document.getElementById("obsObrigatoria");
    let erroLote = document.getElementById("erroLote");
    let erroQtd = document.getElementById("erroQuantidade");
    let infoLote = document.getElementById("infoLote");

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

    let lotes = window.LOTES || [];
    let itens = [];

    // ---------- apoio ----------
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

    function buscarLote(id) {
        for (let i = 0; i < lotes.length; i++) {
            if (lotes[i].id_lote == id) {
                return lotes[i];
            }
        }
        return null;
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

    // ---------- monta a lista de produtos ----------
    let produtos = [];
    lotes.forEach(function (l) {
        let p = produtos.find(function (x) {
            return x.id == l.id_produto;
        });
        if (!p) {
            p = { id: l.id_produto, nome: l.nome,
                  marca: l.marca, vencidos: 0 };
            produtos.push(p);
        }
        if (l.dias < 0) {
            p.vencidos++;
        }
    });

    produtos.sort(function (a, b) {
        return a.nome.localeCompare(b.nome);
    });

    produtos.forEach(function (p) {
        let op = document.createElement("option");
        op.value = p.id;
        op.textContent = p.nome + " - " + p.marca +
            (p.vencidos > 0
                ? "  (" + p.vencidos + " lote(s) vencido(s))"
                : "");
        selProduto.appendChild(op);
    });

    // ---------- produto -> lotes (vencidos primeiro) ----------
    selProduto.addEventListener("change", function () {

        selProduto.classList.remove("is-invalid");
        selLote.innerHTML = "";
        infoLote.textContent = "";
        txtQtd.value = "";

        let idProduto = parseInt(selProduto.value);

        if (idProduto == 0) {
            selLote.disabled = true;
            let op = document.createElement("option");
            op.value = "0";
            op.textContent = "-- Escolha o produto --";
            selLote.appendChild(op);
            return;
        }

        let doProduto = lotes.filter(function (l) {
            return l.id_produto == idProduto;
        });
        doProduto.sort(function (a, b) {
            return a.dias - b.dias;
        });

        let op0 = document.createElement("option");
        op0.value = "0";
        op0.textContent = "-- Selecione o lote --";
        selLote.appendChild(op0);

        doProduto.forEach(function (l) {
            let op = document.createElement("option");
            op.value = l.id_lote;
            op.textContent = l.numero_lote + " | val. " +
                l.validade_br + " | " + situacao(l) +
                " | estoque " + l.estoque;
            if (l.dias < 0) {
                op.className = "text-danger";
            }
            selLote.appendChild(op);
        });

        selLote.disabled = false;
    });

    // ---------- lote escolhido ----------
    selLote.addEventListener("change", function () {

        selLote.classList.remove("is-invalid");
        let l = buscarLote(selLote.value);

        if (l == null) {
            infoLote.textContent = "";
            return;
        }

        txtQtd.max = l.estoque;
        txtQtd.value = l.estoque;

        // lote vencido já sugere o motivo "Vencido"
        if (l.dias < 0) {
            selMotivo.value = "Vencido";
            selMotivo.dispatchEvent(new Event("change"));
        }

        infoLote.textContent = "Estoque do lote: " +
            l.estoque + " | Custo unitário: " +
            (l.custo == null ? "sem compra registrada"
                             : moeda(l.custo));
    });

    // ---------- motivo "Outro" exige observação ----------
    selMotivo.addEventListener("change", function () {
        selMotivo.classList.remove("is-invalid");
        marcaObs.classList.toggle(
            "d-none", selMotivo.value != "Outro");
    });

    txtQtd.addEventListener("input", function () {
        txtQtd.classList.remove("is-invalid");
    });
    txtObs.addEventListener("input", function () {
        txtObs.classList.remove("is-invalid");
    });

    // ---------- tabela de itens ----------
    function desenharItens() {

        corpoItens.innerHTML = "";
        let total = 0;
        let semCusto = false;

        if (itens.length == 0) {
            let tr = document.createElement("tr");
            let td = celula("Nenhum lote adicionado ainda.",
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
            btn.innerHTML = '<i class="bi bi-trash3"></i>';
            btn.addEventListener("click", function () {
                itens.splice(i, 1);
                desenharItens();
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

    // ---------- adicionar ----------
    btnAdicionar.addEventListener("click", function () {

        let l = buscarLote(selLote.value);
        let qtd = Number(txtQtd.value);
        let motivo = selMotivo.value;
        let obs = txtObs.value.trim();

        erroLote.textContent = "Selecione o lote.";
        erroQtd.textContent = "De 1 até o estoque.";

        let ok = true;
        ok = marcar(selProduto,
                    parseInt(selProduto.value) > 0) && ok;
        ok = marcar(selLote, l != null) && ok;

        if (l != null) {
            erroQtd.textContent = "De 1 até " + l.estoque + ".";
            ok = marcar(txtQtd, Number.isInteger(qtd)
                        && qtd >= 1 && qtd <= l.estoque) && ok;

            let jaTem = itens.some(function (it) {
                return it.id_lote == l.id_lote;
            });
            if (jaTem) {
                erroLote.textContent =
                    "Este lote já está na lista.";
                marcar(selLote, false);
                ok = false;
            }
        }

        ok = marcar(selMotivo, motivo != "") && ok;
        ok = marcar(txtObs,
                    motivo != "Outro" || obs != "") && ok;

        if (!ok) {
            return;
        }

        itens.push({
            id_lote: l.id_lote,
            nome: l.nome,
            numero_lote: l.numero_lote,
            validade_br: l.validade_br,
            dias: l.dias,
            custo: l.custo,
            quantidade: qtd,
            motivo: motivo,
            observacao: obs
        });

        desenharItens();

        // limpa para o próximo lote
        selLote.value = "0";
        txtQtd.value = "";
        selMotivo.value = "";
        selMotivo.dispatchEvent(new Event("change"));
        txtObs.value = "";
        infoLote.textContent = "";
    });

    // ---------- finalizar: resumo ----------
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

        let dados = {
            observacao_geral: txtObsGeral.value.trim(),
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
                mostrarMensagem(r.msg, true);
                setTimeout(function () {
                    window.location.reload();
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

    // ---------- cancelar ----------
    document.getElementById("btnCancelar")
        .addEventListener("click", function () {
            if (itens.length > 0) {
                modalCancelar.show();
            }
        });

    document.getElementById("btnConfirmarCancelar")
        .addEventListener("click", function () {
            itens = [];
            txtObsGeral.value = "";
            selProduto.value = "0";
            selProduto.dispatchEvent(new Event("change"));
            desenharItens();
            modalCancelar.hide();
            mostrarMensagem(
                "Descarte cancelado. Nada foi gravado.", false);
        });

    // ---------- ver itens de um descarte ----------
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

    // ---------- veio do relatório com ?lote=ID ----------
    // já escolhe o produto e o lote; o motivo "Vencido"
    // é sugerido sozinho quando o lote está vencido
    let loteInicial = buscarLote(window.LOTE_SELECIONADO);
    if (loteInicial != null) {
        selProduto.value = loteInicial.id_produto;
        selProduto.dispatchEvent(new Event("change"));
        selLote.value = loteInicial.id_lote;
        selLote.dispatchEvent(new Event("change"));
        selLote.scrollIntoView({ block: "center" });
    }

    desenharItens();
});
