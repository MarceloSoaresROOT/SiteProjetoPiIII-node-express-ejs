document.addEventListener("DOMContentLoaded", function () {

    let btns = document.querySelectorAll(".btnExclusao");

    for (let i = 0; i < btns.length; i++) {
        btns[i].addEventListener("click", excluir);
    }

    function excluir() {
        let id = this.dataset.codigoexclusao;

        if (id == null) {
            mostrarAviso("Produto não encontrado.", "erro");
            return;
        }

        pedirConfirmacao("Tem certeza que deseja excluir este produto?", function () {
            let obj = {
                id: id
            }

            fetch('/produtos/excluir', {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(obj)
            })
                .then(r => r.json())
                .then(r => {
                    if (r.ok) {
                        window.location.reload();
                    }
                    else {
                        mostrarAviso(r.msg, "erro");
                    }
                })
                .catch(e => console.log(e));
        });
    }

})
