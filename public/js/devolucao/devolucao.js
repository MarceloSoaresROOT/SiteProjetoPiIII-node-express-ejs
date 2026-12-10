// Tela Descarte / Devolução - parte da DEVOLUÇÃO

document.addEventListener("DOMContentLoaded", function () {

    let selPedido = document.getElementById("pedidoDevolucao");
    let bloco = document.getElementById("blocoItensPedido");
    let corpo = document.getElementById("corpoItensPedido");
    let erro = document.getElementById("erroDevolucao");
    let btnFinalizar = document.getElementById("btnFinalizarDevolucao");
    let btnConfirmar = document.getElementById("btnConfirmarDevolucao");
    let erroGravar = document.getElementById("erroGravarDevolucao");

    let modalDevolucao = new bootstrap.Modal(
        document.getElementById("modalDevolucao"));
    let modalItens = new bootstrap.Modal(
        document.getElementById("modalItensDevolucao"));

    // itens do pedido escolhido (vêm do servidor)
    let itensPedido = [];
    // o que vai ser devolvido (montado no Registrar)
    let devolver = [];

    function celula(texto, classe) {
        let td = document.createElement("td");
        td.textContent = texto;
        if (classe) {
            td.className = classe;
        }
        return td;
    }

    function mostrarErro(div, texto) {
        div.textContent = texto;
        div.classList.remove("d-none");
    }

    function tratarResposta(r) {
        if (r.status == 401) {
            window.location.href = "/login";
            return null;
        }
        return r.json();
    }

    // pedido escolhido: lista os itens
    selPedido.addEventListener("change", function () {

        corpo.innerHTML = "";
        erro.classList.add("d-none");
        itensPedido = [];
        btnFinalizar.disabled = true;

        if (selPedido.value == "") {
            bloco.classList.add("d-none");
            return;
        }

        fetch("/devolucoes/pedido/" + selPedido.value)
            .then(tratarResposta)
            .then(function (r) {
                if (r == null) {
                    return;
                }
                if (!r.ok) {
                    mostrarErro(erro, r.msg);
                    return;
                }

                itensPedido = r.itens;

                itensPedido.forEach(function (it, i) {
                    let pode = it.comprado - it.devolvido;
                    let tr = document.createElement("tr");

                    tr.appendChild(celula(it.nome));
                    tr.appendChild(celula(it.numero_lote));
                    tr.appendChild(celula(it.validade_br +
                        (it.vencido ? " (VENCIDO)" : ""),
                        it.vencido ? "text-danger" : ""));
                    tr.appendChild(celula(it.comprado, "text-end"));
                    tr.appendChild(celula(it.devolvido, "text-end"));

                    let td = document.createElement("td");

                    if (pode <= 0) {
                        td.appendChild(document.createTextNode("tudo devolvido"));
                        td.className = "small text-muted";
                    }
                    else if (it.vencido) {
                        td.appendChild(document.createTextNode("lote vencido"));
                        td.className = "small text-danger";
                    }
                    else {
                        let inQtd = document.createElement("input");
                        inQtd.type = "number";
                        inQtd.min = "0";
                        inQtd.max = pode;
                        inQtd.step = "1";
                        inQtd.placeholder = "até " + pode;
                        inQtd.className = "form-control form-control-sm campoDevolver";
                        inQtd.dataset.indice = i;
                        inQtd.setAttribute("aria-label",
                            "Quantidade devolvida de " + it.nome);
                        inQtd.addEventListener("input", function () {
                            inQtd.classList.remove("is-invalid");
                        });
                        td.appendChild(inQtd);
                    }

                    tr.appendChild(td);
                    corpo.appendChild(tr);
                });

                bloco.classList.remove("d-none");
                btnFinalizar.disabled = false;
            });
    });

    // registrar: confere e mostra o resumo
    btnFinalizar.addEventListener("click", function () {

        erro.classList.add("d-none");
        devolver = [];
        let ok = true;

        corpo.querySelectorAll(".campoDevolver").forEach(function (inQtd) {
            if (inQtd.value == "" || Number(inQtd.value) == 0) {
                inQtd.classList.remove("is-invalid");
                return;
            }

            let it = itensPedido[Number(inQtd.dataset.indice)];
            let pode = it.comprado - it.devolvido;
            let qtd = Number(inQtd.value);

            if (!Number.isInteger(qtd) || qtd < 1 || qtd > pode) {
                inQtd.classList.add("is-invalid");
                ok = false;
                return;
            }

            devolver.push({
                id_produto: it.id_produto,
                id_lote: it.id_lote,
                nome: it.nome,
                numero_lote: it.numero_lote,
                quantidade: qtd
            });
        });

        if (!ok) {
            mostrarErro(erro, "A quantidade de cada item vai de 1 até o que ainda pode ser devolvido.");
            return;
        }

        if (devolver.length == 0) {
            mostrarErro(erro, "Informe a quantidade que voltou de pelo menos um item.");
            return;
        }

        document.getElementById("numeroPedidoDevolucao").textContent =
            selPedido.value;

        let resumo = document.getElementById("resumoDevolucao");
        resumo.innerHTML = "";

        devolver.forEach(function (d) {
            let tr = document.createElement("tr");
            tr.appendChild(celula(d.nome));
            tr.appendChild(celula(d.numero_lote));
            tr.appendChild(celula(d.quantidade, "text-end"));
            resumo.appendChild(tr);
        });

        erroGravar.classList.add("d-none");
        btnConfirmar.disabled = false;
        modalDevolucao.show();
    });

    // confirmar: grava
    btnConfirmar.addEventListener("click", function () {

        btnConfirmar.disabled = true;

        let dados = {
            id_pedido: Number(selPedido.value),
            itens: devolver.map(function (d) {
                return {
                    id_produto: d.id_produto,
                    id_lote: d.id_lote,
                    quantidade: d.quantidade
                };
            })
        };

        fetch("/devolucoes/gravar", {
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
                    modalDevolucao.hide();
                    sessionStorage.setItem("msgDescarte", r.msg);
                    window.location.href = "/descartes?aba=devolucao";
                } else {
                    mostrarErro(erroGravar, r.msg);
                    btnConfirmar.disabled = false;
                }
            })
            .catch(function () {
                mostrarErro(erroGravar, "Não foi possível falar com o servidor.");
                btnConfirmar.disabled = false;
            });
    });

    // ver itens de uma devolução
    document.querySelectorAll(".btnVerDevolucao")
        .forEach(function (btn) {
            btn.addEventListener("click", function () {
                let id = btn.dataset.id;

                fetch("/devolucoes/itens/" + id)
                    .then(tratarResposta)
                    .then(function (r) {
                        if (r == null || !r.ok) {
                            return;
                        }

                        document.getElementById("numeroDevolucaoModal")
                            .textContent = id;

                        let corpoModal = document.getElementById("corpoItensDevolucao");
                        corpoModal.innerHTML = "";

                        r.itens.forEach(function (it) {
                            let tr = document.createElement("tr");
                            tr.appendChild(celula(it.nome_produto));
                            tr.appendChild(celula(it.numero_lote));
                            tr.appendChild(celula(it.quantidade, "text-end"));
                            tr.appendChild(celula(it.motivo));
                            corpoModal.appendChild(tr);
                        });

                        modalItens.show();
                    });
            });
        });
});
