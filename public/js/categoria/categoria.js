document.addEventListener("DOMContentLoaded", function () {

    // campoValido, campoInvalido e limparValidacao
    // vêm de /js/validacao/validacoes.js

    let modalCategoria = new bootstrap.Modal(
        document.getElementById("modalCategoria"));
    let modalExcluir = new bootstrap.Modal(
        document.getElementById("modalExcluir"));

    let idParaExcluir = 0;

    // ---------- Adicionar ----------
    document.getElementById("btnAdicionar")
        .addEventListener("click", function () {
            prepararModal(0, "", "");
            modalCategoria.show();
        });

    // ---------- Editar (lápis) ----------
    let btnsEditar = document.querySelectorAll(".btnEditar");
    for (let i = 0; i < btnsEditar.length; i++) {
        btnsEditar[i].addEventListener("click", function () {
            prepararModal(this.dataset.id, this.dataset.nome,
                this.dataset.descricao);
            modalCategoria.show();
        });
    }

    // o mesmo modal serve para cadastrar (id 0) e alterar (id > 0)
    function prepararModal(id, nome, descricao) {
        document.getElementById("categoriaId").value = id;
        document.getElementById("categoriaNome").value = nome;
        document.getElementById("categoriaDescricao").value = descricao;

        limparValidacao(document.getElementById("categoriaNome"));
        document.getElementById("erroModal").classList.add("d-none");

        if (id == 0) {
            document.getElementById("textoTituloModal").textContent =
                "Adicionar categoria";
            document.getElementById("textoBtnSalvar").textContent =
                "Adicionar";
            document.getElementById("iconeModal").className =
                "bi bi-plus-circle me-1";
        }
        else {
            document.getElementById("textoTituloModal").textContent =
                "Editar categoria";
            document.getElementById("textoBtnSalvar").textContent =
                "Salvar alterações";
            document.getElementById("iconeModal").className =
                "bi bi-pencil-square me-1";
        }
    }

    // ---------- Salvar (cadastrar ou alterar) ----------
    document.getElementById("btnSalvar").addEventListener("click", gravar);

    function gravar() {
        let campoNome = document.getElementById("categoriaNome");

        let id = document.getElementById("categoriaId").value;
        let nome = campoNome.value.trim();
        let descricao = document.getElementById("categoriaDescricao")
            .value.trim();

        limparValidacao(campoNome);

        if (nome.length < 2) {
            campoInvalido(campoNome);
            mostrarErroModal("Preencha corretamente os campos indicados!");
            return;
        }

        campoValido(campoNome);

        let obj = {
            id: id,
            nome: nome,
            descricao: descricao
        };

        let url = "/categorias/cadastrar";
        if (id > 0) {
            url = "/categorias/alterar";
        }

        fetch(url, {
            method: "POST",
            body: JSON.stringify(obj),
            headers: {
                "Content-Type": "application/json"
            }
        })
        .then(r => {
            return r.json();
        })
        .then(r => {
            if (r.ok) {
                window.location.reload();
            }
            else {
                mostrarErroModal(r.msg);
            }
        });
    }

    function mostrarErroModal(texto) {
        let erro = document.getElementById("erroModal");
        erro.textContent = texto;
        erro.classList.remove("d-none");
    }

    // ---------- Excluir (lixeira) ----------
    let btnsExcluir = document.querySelectorAll(".btnExclusao");
    for (let i = 0; i < btnsExcluir.length; i++) {
        btnsExcluir[i].addEventListener("click", function () {
            idParaExcluir = this.dataset.codigoexclusao;
            document.getElementById("textoModalExcluir").textContent =
                'Deseja realmente excluir a categoria "' +
                this.dataset.nome + '"?';
            modalExcluir.show();
        });
    }

    document.getElementById("confirmarExclusao")
        .addEventListener("click", excluir);

    function excluir() {
        let obj = {
            id: idParaExcluir
        };

        fetch("/categorias/excluir", {
            method: "POST",
            body: JSON.stringify(obj),
            headers: {
                "Content-Type": "application/json"
            }
        })
        .then(r => {
            return r.json();
        })
        .then(r => {
            if (r.ok) {
                window.location.reload();
            }
            else {
                modalExcluir.hide();
                mostrarMensagemTela(r.msg);
            }
        });
    }

    // aviso de erro em cima da tabela
    function mostrarMensagemTela(texto) {
        let msg = document.getElementById("mensagemGestao");
        msg.textContent = texto;
        msg.classList.remove("d-none");
        msg.classList.add("alert-danger");
    }

    // ---------- Busca na tabela ----------
    document.getElementById("buscaCategoria")
        .addEventListener("input", function () {
            let termo = this.value.toLowerCase().trim();
            let linhas = document.querySelectorAll(".linha-categoria");

            for (let i = 0; i < linhas.length; i++) {
                let texto = linhas[i].textContent.toLowerCase();
                if (texto.indexOf(termo) >= 0) {
                    linhas[i].style.display = "";
                }
                else {
                    linhas[i].style.display = "none";
                }
            }
        });

});
