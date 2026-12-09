// Relatórios: botão Imprimir e validação dos filtros
// (os filtros vão pela URL: o formulário usa method GET)

document.addEventListener("DOMContentLoaded", function () {

    // ---------- Imprimir / salvar em PDF ----------
    let btnImprimir = document.getElementById("btnImprimir");
    if (btnImprimir != null) {
        btnImprimir.addEventListener("click", function () {
            window.print();
        });
    }

    // a página inicial dos relatórios não tem filtros
    let form = document.getElementById("formFiltros");
    if (form == null) {
        return;
    }

    let inicio = document.getElementById("inicio");
    let fim = document.getElementById("fim");
    let min = document.getElementById("min");
    let max = document.getElementById("max");

    // marca o campo em vermelho (ou tira o vermelho)
    function marcarCampo(campo, valido) {
        if (valido) {
            campo.classList.remove("is-invalid");
        }
        else {
            campo.classList.add("is-invalid");
        }
    }

    // o calendário da data final não deixa escolher
    // dia antes da data inicial
    if (inicio != null && fim != null) {
        fim.min = inicio.value;
        inicio.addEventListener("change", function () {
            fim.min = inicio.value;
        });
    }

    form.addEventListener("submit", function (evento) {

        let ok = true;

        // datas: a final tem que ser igual ou depois da inicial
        if (inicio != null && fim != null) {
            let datasOk = inicio.value == "" || fim.value == "" ||
                fim.value >= inicio.value;
            marcarCampo(fim, datasOk);
            if (!datasOk) {
                ok = false;
            }
        }

        // prejuízo: o máximo tem que ser maior ou igual ao mínimo
        if (min != null && max != null) {
            let valoresOk = true;
            if (min.value != "" && max.value != "") {
                valoresOk = Number(max.value) >= Number(min.value);
            }
            marcarCampo(max, valoresOk);
            if (!valoresOk) {
                ok = false;
            }
        }

        // algum filtro errado: não envia
        if (!ok) {
            evento.preventDefault();
        }
    });

    // tira o vermelho quando o usuário corrige o campo
    let campos = form.querySelectorAll("input");
    for (let i = 0; i < campos.length; i++) {
        campos[i].addEventListener("input", function () {
            this.classList.remove("is-invalid");
        });
    }
});
