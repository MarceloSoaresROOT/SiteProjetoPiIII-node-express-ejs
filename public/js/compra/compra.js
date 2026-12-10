// Tela Efetuar Compra

document.addEventListener("DOMContentLoaded", function () {

    // elementos da tela
    let selFornecedor = document.getElementById("fornecedor");
    let selProduto = document.getElementById("produto");
    let txtQuantidade = document.getElementById("quantidade");
    let txtCusto = document.getElementById("custo");
    let erroProduto = document.getElementById("erroProduto");

    let corpoItens = document.getElementById("corpoItens");
    let lblTotal = document.getElementById("totalCompra");
    let btnAdicionar = document.getElementById("btnAdicionarItem");
    let txtBtnItem = document.getElementById("textoBtnItem");
    let btnCancelarEdicaoItem =
        document.getElementById("btnCancelarEdicaoItem");
    let btnFinalizar = document.getElementById("btnFinalizar");
    let btnCancelar = document.getElementById("btnCancelarCompra");
    let btnConfirmar = document.getElementById("btnConfirmarCompra");
    let btnConfirmarCancelar =
        document.getElementById("btnConfirmarCancelar");
    let caixaMensagem = document.getElementById("mensagemCompra");
    let erroGravar = document.getElementById("erroGravar");

    let modalResumo = new bootstrap.Modal(
        document.getElementById("modalResumo"));
    let modalCancelar = new bootstrap.Modal(
        document.getElementById("modalCancelar"));
    let modalItens = new bootstrap.Modal(
        document.getElementById("modalItens"));
    let modalExcluir = new bootstrap.Modal(
        document.getElementById("modalExcluirCompra"));
    let modalLote = new bootstrap.Modal(
        document.getElementById("modalLote"));

    let hoje = document.getElementById("telaCompra").dataset.hoje;

    // itens da compra que ainda não foi gravada
    let itens = [];

    // posição do item que está sendo editado (-1 = nenhum)
    let itemEditando = -1;

    // compra registrada que está sendo editada (0 = compra nova)
    let compraEditando = 0;

    // funções de apoio
    function moeda(valor) {
        return Number(valor).toLocaleString("pt-BR", {
            style: "currency", currency: "BRL"
        });
    }

    function marcar(campo, valido) {
        if (valido) {
            campo.classList.remove("is-invalid");
        } else {
            campo.classList.add("is-invalid");
        }
        return valido;
    }

    // cria <td> usando textContent (seguro contra código digitado pelo usuário)
    function celula(texto, classe) {
        let td = document.createElement("td");
        td.textContent = texto;
        if (classe) {
            td.className = classe;
        }
        return td;
    }

    function botaoRedondo(classe, titulo, icone, acao) {
        let btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-redondo " + classe;
        btn.title = titulo;
        btn.setAttribute("aria-label", titulo);
        btn.innerHTML = '<i class="bi ' + icone + '" aria-hidden="true"></i>';
        btn.addEventListener("click", acao);
        return btn;
    }

    function mostrarMensagem(texto, sucesso) {
        caixaMensagem.textContent = texto;
        caixaMensagem.className = sucesso
            ? "alert alert-success"
            : "alert alert-danger";
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // a mensagem continua aparecendo depois do reload
    function recarregarComMensagem(texto) {
        sessionStorage.setItem("msgCompra", texto);
        window.location.reload();
    }

    let msgGuardada = sessionStorage.getItem("msgCompra");
    if (msgGuardada != null) {
        sessionStorage.removeItem("msgCompra");
        mostrarMensagem(msgGuardada, true);
    }

    // fetch que trata a sessão expirada (401)
    function chamar(url, dados) {
        let opcoes = {};
        if (dados) {
            opcoes = {
                method: "POST",
                body: JSON.stringify(dados),
                headers: { "Content-Type": "application/json" }
            };
        }
        return fetch(url, opcoes).then(function (r) {
            if (r.status == 401) {
                window.location.href = "/login";
                return null;
            }
            return r.json();
        });
    }

    function totalCompra() {
        let total = 0;
        for (let i = 0; i < itens.length; i++) {
            total += itens[i].quantidade * itens[i].custo_unitario;
        }
        return Math.round(total * 100) / 100;
    }

    // desenha a tabela de itens
    function desenharItens() {

        corpoItens.innerHTML = "";

        if (itens.length == 0) {
            let tr = document.createElement("tr");
            let td = celula("Nenhum item adicionado ainda.",
                "text-center text-muted py-4");
            td.colSpan = 6;
            tr.appendChild(td);
            corpoItens.appendChild(tr);
        }

        for (let i = 0; i < itens.length; i++) {

            let it = itens[i];
            let tr = document.createElement("tr");
            if (i == itemEditando) {
                tr.className = "table-warning";
            }

            tr.appendChild(celula(i + 1));
            tr.appendChild(celula(it.nome_produto));
            tr.appendChild(celula(it.quantidade, "text-end"));
            tr.appendChild(celula(moeda(it.custo_unitario),
                "text-end"));
            tr.appendChild(celula(
                moeda(it.quantidade * it.custo_unitario),
                "text-end"));

            let tdBtn = celula("", "text-center text-nowrap");

            // editar: volta os dados do item para os campos
            tdBtn.appendChild(botaoRedondo(
                "btn-outline-primary me-1", "Editar item",
                "bi-pencil", function () {
                    editarItem(i);
                }));

            // remover
            tdBtn.appendChild(botaoRedondo(
                "btn-outline-danger", "Remover item",
                "bi-trash3", function () {
                    itens.splice(i, 1);
                    limparCamposItem();
                    desenharItens();
                }));

            tr.appendChild(tdBtn);
            corpoItens.appendChild(tr);
        }

        lblTotal.textContent = moeda(totalCompra());
        btnFinalizar.disabled = itens.length == 0;
    }

    // campos do item
    function limparCamposItem() {
        itemEditando = -1;
        selProduto.value = "0";
        txtQuantidade.value = "";
        txtCusto.value = "";
        txtBtnItem.textContent = "Adicionar item";
        btnCancelarEdicaoItem.classList.add("d-none");
        [selProduto, txtQuantidade, txtCusto].forEach(function (c) {
            c.classList.remove("is-invalid");
        });
    }

    function editarItem(i) {
        let it = itens[i];
        itemEditando = i;

        selProduto.value = it.id_produto;
        txtQuantidade.value = it.quantidade;
        txtCusto.value = it.custo_unitario;

        txtBtnItem.textContent = "Salvar item";
        btnCancelarEdicaoItem.classList.remove("d-none");

        desenharItens();
        txtQuantidade.focus();
    }

    btnCancelarEdicaoItem.addEventListener("click", function () {
        limparCamposItem();
        desenharItens();
    });

    // adicionar (ou salvar o item editado)
    btnAdicionar.addEventListener("click", function () {

        let idProduto = parseInt(selProduto.value);
        let qtd = Number(txtQuantidade.value);
        let custo = Number(txtCusto.value);

        erroProduto.textContent = "Selecione o produto.";

        let ok = true;
        ok = marcar(selProduto, idProduto > 0) && ok;
        ok = marcar(txtQuantidade,
            Number.isInteger(qtd) && qtd > 0) && ok;
        ok = marcar(txtCusto, custo > 0) && ok;

        if (!ok) {
            return;
        }

        // cada produto só pode aparecer uma vez na compra
        for (let i = 0; i < itens.length; i++) {
            if (i != itemEditando && itens[i].id_produto == idProduto) {
                erroProduto.textContent =
                    "Este produto já está na compra. Use o lápis para editar.";
                marcar(selProduto, false);
                return;
            }
        }

        let item = {
            id_produto: idProduto,
            nome_produto: selProduto.options[
                selProduto.selectedIndex].text.trim(),
            quantidade: qtd,
            custo_unitario: Math.round(custo * 100) / 100
        };

        if (itemEditando >= 0) {
            itens[itemEditando] = item;
        } else {
            itens.push(item);
        }

        limparCamposItem();
        desenharItens();
        selProduto.focus();
    });

    // tira o vermelho quando o usuário corrige
    [selFornecedor, selProduto, txtQuantidade, txtCusto]
        .forEach(function (campo) {
            campo.addEventListener("input", function () {
                campo.classList.remove("is-invalid");
            });
            campo.addEventListener("change", function () {
                campo.classList.remove("is-invalid");
            });
        });

    // volta a tela para "Nova compra"
    function limparCompra() {
        itens = [];
        compraEditando = 0;
        selFornecedor.value = "0";
        limparCamposItem();
        document.getElementById("tituloCompra").textContent =
            "Nova compra";
        document.getElementById("textoBtnFinalizar").textContent =
            "Finalizar compra";
        desenharItens();
    }

    // finalizar: mostra o resumo
    btnFinalizar.addEventListener("click", function () {

        if (!marcar(selFornecedor,
            parseInt(selFornecedor.value) > 0)) {
            selFornecedor.focus();
            return;
        }

        if (itens.length == 0) {
            return;
        }

        document.getElementById("resumoFornecedor").textContent =
            selFornecedor.options[
                selFornecedor.selectedIndex].text.trim();

        let corpo = document.getElementById("resumoItens");
        corpo.innerHTML = "";

        for (let i = 0; i < itens.length; i++) {
            let it = itens[i];
            let tr = document.createElement("tr");
            tr.appendChild(celula(it.nome_produto));
            tr.appendChild(celula(it.quantidade, "text-end"));
            tr.appendChild(celula(moeda(it.custo_unitario),
                "text-end"));
            tr.appendChild(celula(
                moeda(it.quantidade * it.custo_unitario),
                "text-end"));
            corpo.appendChild(tr);
        }

        document.getElementById("resumoTotal").textContent =
            moeda(totalCompra());

        erroGravar.classList.add("d-none");
        btnConfirmar.disabled = false;
        modalResumo.show();
    });

    // confirmar: grava (ou altera) no servidor
    btnConfirmar.addEventListener("click", function () {

        btnConfirmar.disabled = true;

        let dados = {
            id_fornecedor: parseInt(selFornecedor.value),
            itens: itens
        };

        let url = "/compras/gravar";
        if (compraEditando > 0) {
            url = "/compras/alterar";
            dados.id_compra = compraEditando;
        }

        chamar(url, dados)
            .then(function (r) {
                if (r == null) {
                    return;
                }

                if (r.ok) {
                    modalResumo.hide();
                    limparCompra();
                    // recarrega para a compra aparecer na lista
                    recarregarComMensagem(r.msg);
                }
                else {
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

    // cancelar a compra
    btnCancelar.addEventListener("click", function () {
        if (itens.length == 0
            && parseInt(selFornecedor.value) == 0
            && compraEditando == 0) {
            return;
        }

        if (compraEditando > 0) {
            document.getElementById("tituloCancelar").textContent =
                "Cancelar a edição?";
            document.getElementById("textoCancelar").textContent =
                "As alterações não serão gravadas. A compra continua como estava.";
        } else {
            document.getElementById("tituloCancelar").textContent =
                "Cancelar a compra?";
            document.getElementById("textoCancelar").textContent =
                "Os itens adicionados serão descartados e nada será gravado.";
        }

        modalCancelar.show();
    });

    btnConfirmarCancelar.addEventListener("click", function () {
        let eraEdicao = compraEditando > 0;
        limparCompra();
        modalCancelar.hide();
        mostrarMensagem(eraEdicao
            ? "Edição cancelada. Nada foi alterado."
            : "Compra cancelada. Nada foi gravado.", false);
    });

    // compras registradas

    // busca a compra e os itens no servidor
    function buscarCompra(id) {
        return chamar("/compras/itens/" + id);
    }

    // Ver itens
    let botoesVer = document.querySelectorAll(".btnVerItens");

    for (let i = 0; i < botoesVer.length; i++) {
        botoesVer[i].addEventListener("click", function () {

            let id = this.dataset.id;

            buscarCompra(id).then(function (r) {
                if (r == null || !r.ok) {
                    return;
                }

                document.getElementById(
                    "numeroCompraModal").textContent = id;

                let corpo =
                    document.getElementById("corpoItensCompra");
                corpo.innerHTML = "";

                for (let j = 0; j < r.itens.length; j++) {
                    let it = r.itens[j];
                    let tr = document.createElement("tr");
                    tr.appendChild(celula(it.nome_produto));
                    tr.appendChild(celula(it.numero_lote));
                    tr.appendChild(celula(
                        it.data_validade || "a registrar"));
                    tr.appendChild(celula(it.quantidade,
                        "text-end"));
                    tr.appendChild(celula(
                        moeda(it.custo_unitario), "text-end"));
                    tr.appendChild(celula(
                        moeda(it.subtotal), "text-end"));
                    corpo.appendChild(tr);
                }

                modalItens.show();
            });
        });
    }

    // Editar compra registrada: carrega no formulário de cima
    let botoesEditar = document.querySelectorAll(".btnEditarCompra");

    for (let i = 0; i < botoesEditar.length; i++) {
        botoesEditar[i].addEventListener("click", function () {

            let id = Number(this.dataset.id);

            buscarCompra(id).then(function (r) {
                if (r == null) {
                    return;
                }
                if (!r.ok) {
                    mostrarMensagem(r.msg, false);
                    return;
                }

                compraEditando = id;
                selFornecedor.value = r.compra.id_fornecedor;
                itens = [];

                for (let j = 0; j < r.itens.length; j++) {
                    let it = r.itens[j];
                    let opcao = selProduto.querySelector(
                        'option[value="' + it.id_produto + '"]');

                    itens.push({
                        id_produto: it.id_produto,
                        nome_produto: opcao
                            ? opcao.text.trim()
                            : it.nome_produto,
                        quantidade: it.quantidade,
                        custo_unitario: it.custo_unitario
                    });
                }

                limparCamposItem();
                document.getElementById("tituloCompra").textContent =
                    "Editando a compra nº " + id;
                document.getElementById("textoBtnFinalizar")
                    .textContent = "Salvar alterações";
                caixaMensagem.className = "alert d-none";
                desenharItens();
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        });
    }

    // Excluir compra registrada
    let idExcluir = 0;
    let erroExcluir = document.getElementById("erroExcluir");
    let botoesExcluir = document.querySelectorAll(".btnExcluirCompra");

    for (let i = 0; i < botoesExcluir.length; i++) {
        botoesExcluir[i].addEventListener("click", function () {
            idExcluir = Number(this.dataset.id);
            document.getElementById("numeroExcluir").textContent =
                idExcluir;
            erroExcluir.classList.add("d-none");
            modalExcluir.show();
        });
    }

    document.getElementById("btnConfirmarExcluir")
        .addEventListener("click", function () {
            let btn = this;
            btn.disabled = true;

            chamar("/compras/excluir", { id_compra: idExcluir })
                .then(function (r) {
                    if (r == null) {
                        return;
                    }
                    if (r.ok) {
                        modalExcluir.hide();
                        recarregarComMensagem(r.msg);
                    } else {
                        erroExcluir.textContent = r.msg;
                        erroExcluir.classList.remove("d-none");
                        btn.disabled = false;
                    }
                })
                .catch(function () {
                    erroExcluir.textContent =
                        "Não foi possível falar com o servidor.";
                    erroExcluir.classList.remove("d-none");
                    btn.disabled = false;
                });
        });

    // Registrar lote
    let idCompraLote = 0;
    let corpoLote = document.getElementById("corpoLote");
    let erroLote = document.getElementById("erroLote");
    let btnConfirmarLote = document.getElementById("btnConfirmarLote");
    let botoesLote = document.querySelectorAll(".btnRegistrarLote");

    for (let i = 0; i < botoesLote.length; i++) {
        botoesLote[i].addEventListener("click", function () {

            let id = Number(this.dataset.id);

            buscarCompra(id).then(function (r) {
                if (r == null) {
                    return;
                }
                if (!r.ok) {
                    mostrarMensagem(r.msg, false);
                    return;
                }

                idCompraLote = id;
                document.getElementById("numeroLoteModal")
                    .textContent = r.compra.numero_lote;
                document.getElementById("compraLoteModal")
                    .textContent = id;

                corpoLote.innerHTML = "";

                for (let j = 0; j < r.itens.length; j++) {
                    let it = r.itens[j];
                    let tr = document.createElement("tr");
                    tr.dataset.produto = it.id_produto;

                    tr.appendChild(celula(it.nome_produto));
                    tr.appendChild(celula(it.quantidade, "text-end"));
                    tr.appendChild(celula(
                        moeda(it.custo_unitario), "text-end"));

                    // validade
                    let tdVal = document.createElement("td");
                    let inVal = document.createElement("input");
                    inVal.type = "date";
                    inVal.min = hoje;
                    inVal.className = "form-control campoValidade";
                    inVal.setAttribute("aria-label",
                        "Validade de " + it.nome_produto);
                    tdVal.appendChild(inVal);
                    tr.appendChild(tdVal);

                    // preço de venda (sugere o preço atual)
                    let tdPreco = document.createElement("td");
                    let inPreco = document.createElement("input");
                    inPreco.type = "number";
                    inPreco.min = "0.01";
                    inPreco.step = "0.01";
                    inPreco.className = "form-control campoPreco";
                    inPreco.dataset.custo = it.custo_unitario;
                    inPreco.setAttribute("aria-label",
                        "Preço de venda de " + it.nome_produto);
                    if (it.preco_venda > 0) {
                        inPreco.value = Number(it.preco_venda).toFixed(2);
                    }
                    tdPreco.appendChild(inPreco);

                    let aviso = document.createElement("div");
                    aviso.className = "form-text text-warning-emphasis fw-semibold d-none avisoPreco";
                    aviso.textContent = "Abaixo do custo!";
                    tdPreco.appendChild(aviso);

                    inPreco.addEventListener("input", function () {
                        aviso.classList.toggle("d-none",
                            !(Number(inPreco.value) > 0 &&
                                Number(inPreco.value) < Number(inPreco.dataset.custo)));
                        inPreco.classList.remove("is-invalid");
                    });
                    inVal.addEventListener("input", function () {
                        inVal.classList.remove("is-invalid");
                    });

                    tr.appendChild(tdPreco);
                    corpoLote.appendChild(tr);
                }

                erroLote.classList.add("d-none");
                btnConfirmarLote.disabled = false;
                modalLote.show();
            });
        });
    }

    btnConfirmarLote.addEventListener("click", function () {

        let linhas = corpoLote.querySelectorAll("tr");
        let lotes = [];
        let ok = true;

        for (let i = 0; i < linhas.length; i++) {
            let inVal = linhas[i].querySelector(".campoValidade");
            let inPreco = linhas[i].querySelector(".campoPreco");

            ok = marcar(inVal,
                inVal.value != "" && inVal.value >= hoje) && ok;
            ok = marcar(inPreco, Number(inPreco.value) > 0) && ok;

            lotes.push({
                id_produto: Number(linhas[i].dataset.produto),
                data_validade: inVal.value,
                preco_venda: Number(inPreco.value)
            });
        }

        if (!ok) {
            erroLote.textContent =
                "Informe a validade (hoje ou futura) e o preço de venda de todos os produtos.";
            erroLote.classList.remove("d-none");
            return;
        }

        btnConfirmarLote.disabled = true;

        chamar("/compras/registrar-lote", {
            id_compra: idCompraLote,
            itens: lotes
        })
            .then(function (r) {
                if (r == null) {
                    return;
                }
                if (r.ok) {
                    modalLote.hide();
                    recarregarComMensagem(r.msg);
                } else {
                    erroLote.textContent = r.msg;
                    erroLote.classList.remove("d-none");
                    btnConfirmarLote.disabled = false;
                }
            })
            .catch(function () {
                erroLote.textContent =
                    "Não foi possível falar com o servidor.";
                erroLote.classList.remove("d-none");
                btnConfirmarLote.disabled = false;
            });
    });

    desenharItens();
});
