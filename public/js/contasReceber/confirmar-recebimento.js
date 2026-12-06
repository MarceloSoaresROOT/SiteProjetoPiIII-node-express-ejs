document.addEventListener("DOMContentLoaded", function () {
    console.log("entrou")

    let btns = document.querySelectorAll('.btnConfirmarRecebimento');

    btns.forEach(function (btn) {
        btn.addEventListener("click", confirmar)
    })

    function confirmar() {
        let btn = this;

        if (!confirm('Confirmar o recebimento de ' + btn.dataset.valor + ' do pedido #' + btn.dataset.pedido + '?')) {
            return;
        }

        // evita clique duplo
        btn.disabled = true;

        let obj =
        {
            id_pedido: btn.dataset.pedido
        }

        fetch("/contas-receber/confirmar", {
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
                window.location.reload();
            }
            else {
                console.log(r.ok)
                alert(r.msg);
                btn.disabled = false;
            }
        })
    }

})
