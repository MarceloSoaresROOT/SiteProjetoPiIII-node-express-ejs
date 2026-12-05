// Relatórios: validação dos filtros e botão Imprimir
// (os filtros são enviados pela URL, com method GET)

document.addEventListener("DOMContentLoaded", function () {

    // ---------- Imprimir / salvar em PDF ----------
    let btnImprimir = document.getElementById("btnImprimir");
    if (btnImprimir) {
        btnImprimir.addEventListener("click", function () {
            window.print();
        });
    }

    let form = document.getElementById("formFiltros");
    if (!form) {
        return;
    }

    let inicio = document.getElementById("inicio");
    let fim = document.getElementById("fim");
    let min = document.getElementById("min");
    let max = document.getElementById("max");
    let dias = document.getElementById("dias");

    function marcar(campo, valido) {
        campo.classList.toggle("is-invalid", !valido);
        return valido;
    }

    // o fim não pode ser antes do início
    if (inicio && fim) {
        fim.min = inicio.value;
        inicio.addEventListener("change", function () {
            fim.min = inicio.value;
        });
    }

    form.addEventListener("submit", function (evento) {

        let ok = true;

        // datas: data final igual ou depois da inicial
        if (inicio && fim) {
            ok = marcar(fim, inicio.value == ""
                        || fim.value == ""
                        || fim.value >= inicio.value) && ok;
        }

        // prejuízo: máximo maior ou igual ao mínimo
        if (min && max && min.value != "" && max.value != "") {
            ok = marcar(max, Number(max.value)
                        >= Number(min.value)) && ok;
        } else if (max) {
            marcar(max, true);
        }

        // dias: de 0 a 365
        if (dias) {
            let d = Number(dias.value);
            ok = marcar(dias, dias.value == ""
                        || (Number.isInteger(d)
                            && d >= 0 && d <= 365)) && ok;
        }

        if (!ok) {
            evento.preventDefault();
        }
    });

    // tira o vermelho quando o usuário corrige
    form.querySelectorAll("input").forEach(function (campo) {
        campo.addEventListener("input", function () {
            campo.classList.remove("is-invalid");
        });
    });
});
