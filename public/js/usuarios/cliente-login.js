// -------------------------------------------------
// Login do cliente (modal "Minha Conta")
// Envia JSON para POST /cliente/login e espera { ok, msg }
// -------------------------------------------------
document.addEventListener("DOMContentLoaded", function () {

    const btnConta = document.getElementById("btn-conta");
    const modalEl = document.getElementById("modalConta");
    const form = document.getElementById("formLogin");

    if (!form || !modalEl) return;

    const inputEmail = document.getElementById("loginEmail");
    const inputSenha = document.getElementById("loginSenha");
    const checkLembrar = document.getElementById("loginLembrar");
    const btnVerSenha = document.getElementById("btnVerSenha");
    const iconeVerSenha = document.getElementById("iconeVerSenha");
    const btnEntrar = document.getElementById("btnEntrar");
    const textoBtnEntrar = document.getElementById("textoBtnEntrar");
    const divErro = document.getElementById("erroLogin");

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const CHAVE_EMAIL = "greengo_email_lembrado";

    // ---------- "Confirmar pedido" sem login: pede o login antes ----------
    // clienteLogado vem do index.ejs
    const btnConfirmar = document.getElementById("btnConfirmar");
    const modalCarrinhoEl = document.getElementById("modalCarrinho");

    if (btnConfirmar && modalCarrinhoEl
        && typeof clienteLogado !== "undefined" && !clienteLogado) {

        // captura: roda antes dos outros cliques do botão e os cancela
        btnConfirmar.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopImmediatePropagation();

            // fecha o carrinho e, quando terminar, abre o login
            modalCarrinhoEl.addEventListener("hidden.bs.modal", function () {
                modal.show();
            }, { once: true });

            bootstrap.Modal.getOrCreateInstance(modalCarrinhoEl).hide();
        }, true);
    }

    // ---------- abrir o modal pelo link "Minha Conta" ----------
    if (btnConta) {
        btnConta.addEventListener("click", function (e) {
            e.preventDefault();
            modal.show();
        });
    }

    // ---------- "Lembrar de mim": preenche o e-mail salvo ----------
    try {
        const emailSalvo = localStorage.getItem(CHAVE_EMAIL);
        if (emailSalvo) {
            inputEmail.value = emailSalvo;
            checkLembrar.checked = true;
        }
    } catch (e) { /* localStorage indisponível: ignora */ }

    // ---------- mostrar / ocultar senha ----------
    btnVerSenha.addEventListener("click", function () {
        const mostrando = inputSenha.type === "text";
        inputSenha.type = mostrando ? "password" : "text";
        iconeVerSenha.className = mostrando ? "bi bi-eye" : "bi bi-eye-slash";
        btnVerSenha.setAttribute(
            "aria-label", mostrando ? "Mostrar senha" : "Ocultar senha"
        );
    });

    // ---------- mensagens de erro ----------
    function mostrarErro(msg) {
        divErro.textContent = msg;
        divErro.classList.remove("d-none");
    }

    function limparErro() {
        divErro.textContent = "";
        divErro.classList.add("d-none");
    }

    // ---------- estado do botão ----------
    function carregando(sim) {
        btnEntrar.disabled = sim;
        textoBtnEntrar.textContent = sim ? "Entrando..." : "Entrar";
    }

    // ---------- limpa o formulário ao fechar o modal ----------
    modalEl.addEventListener("hidden.bs.modal", function () {
        form.classList.remove("was-validated");
        inputSenha.value = "";
        inputSenha.type = "password";
        iconeVerSenha.className = "bi bi-eye";
        limparErro();
        carregando(false);
    });

    // ---------- envio do formulário ----------
    form.addEventListener("submit", async function (evento) {
        evento.preventDefault();
        limparErro();

        if (!form.checkValidity()) {
            form.classList.add("was-validated");
            return;
        }

        const email = inputEmail.value.trim();
        const senha = inputSenha.value;

        carregando(true);

        try {
            const resposta = await fetch("/cliente/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email, senha: senha })
            });

            const dados = await resposta.json();

            if (!dados.ok) {
                mostrarErro(dados.msg || "Não foi possível entrar.");
                carregando(false);
                return;
            }

            // guarda ou apaga o e-mail conforme o "Lembrar de mim"
            try {
                if (checkLembrar.checked) {
                    localStorage.setItem(CHAVE_EMAIL, email);
                } else {
                    localStorage.removeItem(CHAVE_EMAIL);
                }
            } catch (e) { /* ignora */ }

            // login ok: recarrega a página já com a sessão do cliente
            window.location.reload();

        } catch (erro) {
            console.log(erro);
            mostrarErro("Erro de conexão. Tente novamente.");
            carregando(false);
        }
    });
});
