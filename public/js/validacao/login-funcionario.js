// Validação do formulário de login do funcionário
// (o resumo executivo exige validação em JavaScript)

document.addEventListener("DOMContentLoaded", function () {

    let form = document.getElementById("formLogin");
    let email = document.getElementById("email");
    let senha = document.getElementById("senha");

    function emailValido(valor) {
        let padrao = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return padrao.test(valor);
    }

    function marcar(campo, valido) {
        if (valido) {
            campo.classList.remove("is-invalid");
            campo.classList.add("is-valid");
        } else {
            campo.classList.remove("is-valid");
            campo.classList.add("is-invalid");
        }
    }

    form.addEventListener("submit", function (evento) {

        let okEmail = emailValido(email.value.trim());
        let okSenha = senha.value.length >= 4;

        marcar(email, okEmail);
        marcar(senha, okSenha);

        // só envia se os dois campos estiverem certos
        if (!okEmail || !okSenha) {
            evento.preventDefault();
        }
    });

    // tira o vermelho enquanto o usuário corrige
    email.addEventListener("input", function () {
        email.classList.remove("is-invalid");
    });
    senha.addEventListener("input", function () {
        senha.classList.remove("is-invalid");
    });
});
