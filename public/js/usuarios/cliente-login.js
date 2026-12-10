// Login do cliente (modal "Minha Conta")
document.addEventListener("DOMContentLoaded", function () {

    let btnConta = document.getElementById("btn-conta");
    let modalConta = document.getElementById("modalConta");
    let form = document.getElementById("formLogin");

    // cliente logado: o modal não existe na página
    if (form == null || modalConta == null) {
        return;
    }

    let inputEmail = document.getElementById("loginEmail");
    let inputSenha = document.getElementById("loginSenha");
    let checkLembrar = document.getElementById("loginLembrar");
    let btnVerSenha = document.getElementById("btnVerSenha");
    let iconeVerSenha = document.getElementById("iconeVerSenha");
    let btnEntrar = document.getElementById("btnEntrar");
    let textoBtnEntrar = document.getElementById("textoBtnEntrar");
    let divErro = document.getElementById("erroLogin");

    let modal = bootstrap.Modal.getOrCreateInstance(modalConta);

    // "Confirmar pedido" sem login: fecha o carrinho e abre o login
    let btnConfirmar = document.getElementById("btnConfirmar");
    let modalCarrinho = document.getElementById("modalCarrinho");

    if (btnConfirmar != null && modalCarrinho != null && idClienteLogado == 0) {
        btnConfirmar.addEventListener("click", function (e) {
            // carrinho vazio: deixa o aviso do carrinho aparecer
            let contador = document.getElementById("contadorCarrinho");
            if (contador != null && contador.textContent.trim() == "0") {
                return;
            }

            e.preventDefault();
            e.stopImmediatePropagation();

            modalCarrinho.addEventListener("hidden.bs.modal", function () {
                mostrarErro("Entre na sua conta (ou crie uma) para confirmar o pedido. Seu carrinho foi mantido.");
                modal.show();
            }, { once: true });

            bootstrap.Modal.getOrCreateInstance(modalCarrinho).hide();
        }, true);
    }

    if (btnConta != null) {
        btnConta.addEventListener("click", function (e) {
            e.preventDefault();
            modal.show();
        });
    }

    // "Lembrar de mim": preenche o e-mail salvo
    let emailSalvo = localStorage.getItem("greengoEmail");
    if (emailSalvo != null) {
        inputEmail.value = emailSalvo;
        checkLembrar.checked = true;
    }

    btnVerSenha.addEventListener("click", mostrarOcultarSenha);
    modalConta.addEventListener("hidden.bs.modal", limparFormulario);
    form.addEventListener("submit", entrar);

    function mostrarOcultarSenha() {
        if (inputSenha.type == "password") {
            inputSenha.type = "text";
            iconeVerSenha.className = "bi bi-eye-slash";
            btnVerSenha.setAttribute("aria-label", "Ocultar senha");
        }
        else {
            inputSenha.type = "password";
            iconeVerSenha.className = "bi bi-eye";
            btnVerSenha.setAttribute("aria-label", "Mostrar senha");
        }
    }

    function mostrarErro(msg) {
        divErro.textContent = msg;
        divErro.classList.remove("d-none");
    }

    function limparErro() {
        divErro.textContent = "";
        divErro.classList.add("d-none");
    }

    function carregando(sim) {
        btnEntrar.disabled = sim;
        if (sim) {
            textoBtnEntrar.textContent = "Entrando...";
        }
        else {
            textoBtnEntrar.textContent = "Entrar";
        }
    }

    function limparFormulario() {
        form.classList.remove("was-validated");
        inputSenha.value = "";
        inputSenha.type = "password";
        iconeVerSenha.className = "bi bi-eye";
        limparErro();
        carregando(false);
    }

    function entrar(evento) {
        evento.preventDefault();
        limparErro();

        if (!form.checkValidity()) {
            form.classList.add("was-validated");
            return;
        }

        let dados = {
            email: inputEmail.value.trim(),
            senha: inputSenha.value
        };

        carregando(true);

        fetch("/cliente/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dados)
        })
            .then(r => {
                return r.json();
            })
            .then(r => {
                if (r.ok) {
                    // guarda ou apaga o e-mail conforme o "Lembrar de mim"
                    if (checkLembrar.checked) {
                        localStorage.setItem("greengoEmail", dados.email);
                    }
                    else {
                        localStorage.removeItem("greengoEmail");
                    }

                    // recarrega a página já com a sessão do cliente
                    window.location.reload();
                }
                else {
                    mostrarErro(r.msg);
                    carregando(false);
                }
            })
            .catch(e => {
                console.log(e);
                mostrarErro("Erro de conexão. Tente novamente.");
                carregando(false);
            });
    }
});
