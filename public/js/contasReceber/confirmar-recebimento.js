document.addEventListener("DOMContentLoaded", function () {

    let btns = document.querySelectorAll('.btnConfirmarRecebimento');

    for (let i = 0; i < btns.length; i++) {
        btns[i].addEventListener("click", confirmar);
    }

    function confirmar() {
        let btn = this;

        pedirConfirmacao("Confirmar o recebimento de " + btn.dataset.valor +
            " do pedido #" + btn.dataset.pedido + "?", function () {
                enviarRecebimento(btn);
            });
    }

    function enviarRecebimento(btn) {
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
