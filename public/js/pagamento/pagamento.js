document.addEventListener("DOMContentLoaded", function () {
    console.log("entrou")

    let btn = document.querySelector('#btnConfirmarPagamento');
    let erro = document.querySelector('#erroPagamento');

    btn.addEventListener("click", gravar)

    function mostrarErro(texto) {
        erro.textContent = texto;
        erro.classList.remove('d-none');
    }

    function gravar(e) {
        // evita o envio normal do formulário
        e.preventDefault();

        let marcada = document.querySelector('input[name="forma_pagamento"]:checked');

        if (!marcada) {
            mostrarErro('Escolha a forma de pagamento.');
            return;
        }

        // evita clique duplo
        btn.disabled = true;

        let id_pedido = document.querySelector('#id_pedido').value;

        let obj =
        {
            id_pedido: id_pedido,
            forma_pagamento: marcada.value
        }

        fetch("/pedidos/pagamento", {
            method: 'POST',
            body: JSON.stringify(obj),
            headers: {
                "Content-Type": "application/json",
            }
        })
        .then(r => {
            return r.json();
        })
        .then(r => {
            if (r.ok) {
                console.log(r.ok)
                window.location.href = "/pedidos/" + id_pedido + "?novo=1";
            }
            else {
                console.log(r.ok)
                mostrarErro(r.msg);
                btn.disabled = false;
            }
        })
    }

})
