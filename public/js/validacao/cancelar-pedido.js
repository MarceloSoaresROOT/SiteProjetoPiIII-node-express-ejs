document.addEventListener("DOMContentLoaded", function () {

    let btn = document.querySelector('#btnCancelarPedido');

    if (btn) {
        btn.addEventListener("click", cancelar)
    }

    function cancelar() {
        pedirConfirmacao("Deseja realmente cancelar este pedido? " +
            "Esta ação não pode ser desfeita.", enviarCancelamento);
    }

    function enviarCancelamento() {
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
            .then(r => r.json())
            .then(r => {
                if (r.ok) {
                    window.location.reload();
                }
                else {
                    mostrarAviso(r.msg, "erro");
                    btn.disabled = false;
                }
            })
            .catch(e => console.log(e));
    }

})
