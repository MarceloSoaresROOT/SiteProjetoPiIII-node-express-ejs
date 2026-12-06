document.addEventListener("DOMContentLoaded", function () {
    console.log("entrou")

    let btn = document.querySelector('#btnCancelarPedido');

    if (btn) {
        btn.addEventListener("click", cancelar)
    }

    function cancelar() {
        if (!confirm('Deseja realmente cancelar este pedido? Esta ação não pode ser desfeita.')) {
            return;
        }

        // evita clique duplo
        btn.disabled = true;

        let obj =
        {
            id_pedido: btn.dataset.pedido
        }

        fetch("/pedidos/cancelar", {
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
