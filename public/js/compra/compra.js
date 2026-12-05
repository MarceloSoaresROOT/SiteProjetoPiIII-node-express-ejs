// Tela Efetuar Compra
// - monta a lista de itens (carrinho) no navegador
// - valida cada campo em JavaScript
// - mostra o resumo e envia tudo de uma vez

document.addEventListener("DOMContentLoaded", function () {

    // ---------- elementos da tela ----------
    let selFornecedor = document.getElementById("fornecedor");
    let selProduto = document.getElementById("produto");
    let txtLote = document.getElementById("numeroLote");
    let txtValidade = document.getElementById("validade");
    let txtQuantidade = document.getElementById("quantidade");
    let txtCusto = document.getElementById("custo");
    let erroLote = document.getElementById("erroLote");

    let corpoItens = document.getElementById("corpoItens");
    let lblTotal = document.getElementById("totalCompra");
    let btnAdicionar = document.getElementById("btnAdicionarItem");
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

    let hoje = txtValidade.dataset.hoje;

    // itens da compra que ainda não foi gravada
    let itens = [];

    // ---------- funções de apoio ----------
    function moeda(valor) {
        return Number(valor).toLocaleString("pt-BR", {
            style: "currency", currency: "BRL"
        });
    }

    // "2026-12-10" -> "10/12/2026"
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

    // cria <td> usando textContent (seguro contra
    // código digitado pelo usuário)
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

    function totalCompra() {
        let total = 0;
        for (let i = 0; i < itens.length; i++) {
            total += itens[i].quantidade * itens[i].custo_unitario;
        }
        return Math.round(total * 100) / 100;
    }

    // ---------- desenha a tabela de itens ----------
    function desenharItens() {

        corpoItens.innerHTML = "";

        if (itens.length == 0) {
            let tr = document.createElement("tr");
            let td = celula("Nenhum item adicionado ainda.",
                            "text-center text-muted py-4");
            td.colSpan = 8;
            tr.appendChild(td);
            corpoItens.appendChild(tr);
        }

        for (let i = 0; i < itens.length; i++) {

            let it = itens[i];
            let tr = document.createElement("tr");

            tr.appendChild(celula(i + 1));
            tr.appendChild(celula(it.nome_produto));
            tr.appendChild(celula(it.numero_lote));
            tr.appendChild(celula(dataBR(it.data_validade)));
            tr.appendChild(celula(it.quantidade, "text-end"));
            tr.appendChild(celula(moeda(it.custo_unitario),
                                  "text-end"));
            tr.appendChild(celula(
                moeda(it.quantidade * it.custo_unitario),
                "text-end"));

            let tdBtn = celula("", "text-center");
            let btn = document.createElement("button");
            btn.type = "button";
            btn.className =
                "btn btn-outline-danger btn-redondo";
            btn.title = "Remover item";
            btn.innerHTML = '<i class="bi bi-trash3"></i>';
            btn.addEventListener("click", function () {
                itens.splice(i, 1);
                desenharItens();
            });
            tdBtn.appendChild(btn);
            tr.appendChild(tdBtn);

            corpoItens.appendChild(tr);
        }

        lblTotal.textContent = moeda(totalCompra());
        btnFinalizar.disabled = itens.length == 0;
    }

    // ---------- adicionar item ----------
    btnAdicionar.addEventListener("click", function () {

        let idProduto = parseInt(selProduto.value);
        let lote = txtLote.value.trim().toUpperCase();
        let validade = txtValidade.value;
        let qtd = Number(txtQuantidade.value);
        let custo = Number(txtCusto.value);

        erroLote.textContent = "Informe o lote.";

        let ok = true;
        ok = marcar(selProduto, idProduto > 0) && ok;
        ok = marcar(txtLote,
                    lote != "" && lote.length <= 50) && ok;
        ok = marcar(txtValidade,
                    validade != "" && validade >= hoje) && ok;
        ok = marcar(txtQuantidade,
                    Number.isInteger(qtd) && qtd > 0) && ok;
        ok = marcar(txtCusto, custo > 0) && ok;

        if (!ok) {
            return;
        }

        // mesmo produto com o mesmo lote já está na lista?
        for (let i = 0; i < itens.length; i++) {
            if (itens[i].id_produto == idProduto
                && itens[i].numero_lote == lote) {
                erroLote.textContent =
                    "Este lote já foi adicionado.";
                marcar(txtLote, false);
                return;
            }
        }

        itens.push({
            id_produto: idProduto,
            nome_produto: selProduto.options[
                selProduto.selectedIndex].text.trim(),
            numero_lote: lote,
            data_validade: validade,
            quantidade: qtd,
            custo_unitario: Math.round(custo * 100) / 100
        });

        desenharItens();

        // limpa os campos do item (mantém o produto)
        txtLote.value = "";
        txtValidade.value = "";
        txtQuantidade.value = "";
        txtCusto.value = "";
        txtLote.focus();
    });

    // tira o vermelho quando o usuário corrige
    [selFornecedor, selProduto, txtLote, txtValidade,
     txtQuantidade, txtCusto].forEach(function (campo) {
        campo.addEventListener("input", function () {
            campo.classList.remove("is-invalid");
        });
        campo.addEventListener("change", function () {
            campo.classList.remove("is-invalid");
        });
    });

    // ---------- finalizar: mostra o resumo ----------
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
            tr.appendChild(celula(it.numero_lote));
            tr.appendChild(celula(dataBR(it.data_validade)));
            tr.appendChild(celula(it.quantidade, "text-end"));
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

    // ---------- confirmar: grava no servidor ----------
    btnConfirmar.addEventListener("click", function () {

        btnConfirmar.disabled = true;

        let dados = {
            id_fornecedor: parseInt(selFornecedor.value),
            itens: itens
        };

        fetch("/compras/gravar", {
            method: "POST",
            body: JSON.stringify(dados),
            headers: { "Content-Type": "application/json" }
        })
        .then(function (r) {
            // sessão expirou: volta para o login
            if (r.status == 401) {
                window.location.href = "/login";
                return null;
            }
            return r.json();
        })
        .then(function (r) {
            if (r == null) {
                return;
            }

            if (r.ok) {
                modalResumo.hide();
                itens = [];
                desenharItens();
                mostrarMensagem(r.msg, true);
                // recarrega para a compra aparecer na lista
                setTimeout(function () {
                    window.location.reload();
                }, 1800);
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

    // ---------- cancelar a compra (fluxo 8.1) ----------
    btnCancelar.addEventListener("click", function () {
        if (itens.length == 0
            && parseInt(selFornecedor.value) == 0) {
            return;
        }
        modalCancelar.show();
    });

    btnConfirmarCancelar.addEventListener("click", function () {
        itens = [];
        selFornecedor.value = "0";
        selProduto.value = "0";
        desenharItens();
        modalCancelar.hide();
        mostrarMensagem(
            "Compra cancelada. Nada foi gravado.", false);
    });

    // ---------- ver itens de uma compra registrada ----------
    let botoesVer = document.querySelectorAll(".btnVerItens");

    for (let i = 0; i < botoesVer.length; i++) {
        botoesVer[i].addEventListener("click", function () {

            let id = this.dataset.id;

            fetch("/compras/itens/" + id)
            .then(function (r) {
                if (r.status == 401) {
                    window.location.href = "/login";
                    return null;
                }
                return r.json();
            })
            .then(function (r) {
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
                    tr.appendChild(celula(it.data_validade));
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

    desenharItens();
});
