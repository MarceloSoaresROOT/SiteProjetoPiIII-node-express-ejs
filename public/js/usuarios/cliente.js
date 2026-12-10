// Criar conta do cliente (CPF ou CNPJ)
// validarCPFValor, validarCNPJValor, campoValido, campoInvalido
// e limparValidacao vêm de validacoes.js
document.addEventListener("DOMContentLoaded", function () {

    let formCriarConta = document.getElementById("formCriarConta");

    // cliente logado: o modal não existe na página
    if (formCriarConta == null) {
        return;
    }

    let abaEntrar = document.getElementById("abaEntrar");
    let loginEmail = document.getElementById("loginEmail");
    let loginSenha = document.getElementById("loginSenha");

    let tipoPF = document.getElementById("cadTipoPF");
    let tipoPJ = document.getElementById("cadTipoPJ");

    let cadNome = document.getElementById("cadNome");
    let cadCpf = document.getElementById("cadCpf");
    let cadNascimento = document.getElementById("cadNascimento");

    let cadRazao = document.getElementById("cadRazao");
    let cadFantasia = document.getElementById("cadFantasia");
    let cadCnpj = document.getElementById("cadCnpj");

    let cadEmail = document.getElementById("cadEmail");
    let cadTelefone = document.getElementById("cadTelefone");
    let cadSenha = document.getElementById("cadSenha");
    let cadConfirmaSenha = document.getElementById("cadConfirmaSenha");

    let erroCadastro = document.getElementById("erroCadastro");
    let sucessoCadastro = document.getElementById("sucessoCadastro");
    let btnCadastrar = document.getElementById("btnCadastrar");
    let textoBtnCadastrar = document.getElementById("textoBtnCadastrar");

    let hoje = new Date().toISOString().substring(0, 10);
    cadNascimento.max = hoje;

    tipoPF.addEventListener("change", trocarTipo);
    tipoPJ.addEventListener("change", trocarTipo);
    cadCpf.addEventListener("input", mascaraCpf);
    cadCnpj.addEventListener("input", mascaraCnpj);
    cadTelefone.addEventListener("input", mascaraTelefone);
    formCriarConta.addEventListener("submit", cadastrar);

    function mostrar(alerta, msg) {
        alerta.textContent = msg;
        alerta.classList.remove("d-none");
    }

    function esconder(alerta) {
        alerta.classList.add("d-none");
    }

    function ehPJ() {
        return tipoPJ.checked;
    }

    // mostra os campos de PF ou de PJ
    function trocarTipo() {
        let camposPF = formCriarConta.querySelectorAll(".campos-pf");
        let camposPJ = formCriarConta.querySelectorAll(".campos-pj");

        for (let i = 0; i < camposPF.length; i++) {
            camposPF[i].classList.toggle("d-none", ehPJ());
        }
        for (let i = 0; i < camposPJ.length; i++) {
            camposPJ[i].classList.toggle("d-none", !ehPJ());
        }

        esconder(erroCadastro);
    }

    function mascaraCpf() {
        let v = cadCpf.value.replace(/\D/g, "").substring(0, 11);
        v = v.replace(/(\d{3})(\d)/, "$1.$2");
        v = v.replace(/(\d{3})(\d)/, "$1.$2");
        v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
        cadCpf.value = v;
    }

    function mascaraCnpj() {
        let v = cadCnpj.value.replace(/\D/g, "").substring(0, 14);
        v = v.replace(/^(\d{2})(\d)/, "$1.$2");
        v = v.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
        v = v.replace(/\.(\d{3})(\d)/, ".$1/$2");
        v = v.replace(/(\d{4})(\d)/, "$1-$2");
        cadCnpj.value = v;
    }

    function mascaraTelefone() {
        let v = cadTelefone.value.replace(/\D/g, "").substring(0, 11);
        v = v.replace(/(\d{2})(\d)/, "($1) $2");
        v = v.replace(/(\d{5})(\d)/, "$1-$2");
        cadTelefone.value = v;
    }

    function marcar(campo, ok) {
        if (ok) {
            campoValido(campo);
        }
        else {
            campoInvalido(campo);
        }
        return ok;
    }

    function validarFormulario() {
        let valido = true;

        if (ehPJ()) {
            valido = marcar(cadRazao, cadRazao.value.trim().length >= 3) && valido;
            valido = marcar(cadCnpj, validarCNPJValor(cadCnpj.value)) && valido;
        }
        else {
            let nome = cadNome.value.trim();
            let nomeOk = /^[A-Za-zÀ-ÿ\s]{3,}$/.test(nome) && nome.indexOf(" ") > 0;
            let nascOk = cadNascimento.value != "" &&
                cadNascimento.value >= "1920-01-01" && cadNascimento.value <= hoje;

            valido = marcar(cadNome, nomeOk) && valido;
            valido = marcar(cadCpf, validarCPFValor(cadCpf.value)) && valido;
            valido = marcar(cadNascimento, nascOk) && valido;
        }

        valido = marcar(cadEmail, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cadEmail.value.trim())) && valido;
        valido = marcar(cadTelefone, cadTelefone.value.replace(/\D/g, "").length >= 10) && valido;
        valido = marcar(cadSenha, cadSenha.value.length >= 6) && valido;
        valido = marcar(cadConfirmaSenha, cadConfirmaSenha.value != "" &&
            cadConfirmaSenha.value == cadSenha.value) && valido;

        return valido;
    }

    function limparCampos() {
        formCriarConta.reset();

        let campos = formCriarConta.querySelectorAll(".is-valid, .is-invalid");
        for (let i = 0; i < campos.length; i++) {
            limparValidacao(campos[i]);
        }

        trocarTipo();
    }

    function cadastrar(e) {
        e.preventDefault();
        esconder(erroCadastro);
        esconder(sucessoCadastro);

        if (!validarFormulario()) {
            mostrar(erroCadastro, "Corrija os campos marcados em vermelho.");
            return;
        }

        let dados = {
            tipo: ehPJ() ? "PJ" : "PF",
            email: cadEmail.value.trim(),
            telefone: cadTelefone.value,
            senha: cadSenha.value
        };

        if (ehPJ()) {
            dados.razao_social = cadRazao.value.trim();
            dados.nome_fantasia = cadFantasia.value.trim();
            dados.cnpj = cadCnpj.value;
        }
        else {
            dados.nome = cadNome.value.trim();
            dados.cpf = cadCpf.value;
            dados.nascimento = cadNascimento.value;
        }

        btnCadastrar.disabled = true;
        textoBtnCadastrar.textContent = "Cadastrando...";

        fetch("/cadastrar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dados)
        })
            .then(r => {
                return r.json();
            })
            .then(r => {
                btnCadastrar.disabled = false;
                textoBtnCadastrar.textContent = "Cadastrar";

                if (r.ok) {
                    mostrar(sucessoCadastro, r.msg);
                    limparCampos();

                    // vai para a aba Entrar com o e-mail preenchido
                    setTimeout(function () {
                        esconder(sucessoCadastro);
                        loginEmail.value = dados.email;
                        bootstrap.Tab.getOrCreateInstance(abaEntrar).show();
                        loginSenha.focus();
                    }, 1500);
                }
                else {
                    mostrar(erroCadastro, r.msg);
                }
            })
            .catch(e => {
                console.log(e);
                mostrar(erroCadastro, "Erro ao cadastrar. Tente novamente.");
                btnCadastrar.disabled = false;
                textoBtnCadastrar.textContent = "Cadastrar";
            });
    }
});
