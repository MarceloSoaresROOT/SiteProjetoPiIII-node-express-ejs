// Avisos na tela no lugar do alert() e do confirm() do navegador
// (o toast e o modal ficam no layout)

// mostra um aviso no canto da tela
// tipo: "sucesso" (verde) ou "erro" (vermelho)
function mostrarAviso(texto, tipo) {
    let toast = document.getElementById("toastAviso");
    document.getElementById("textoToastAviso").textContent = texto;

    toast.classList.remove("text-bg-success", "text-bg-danger");
    if (tipo == "sucesso") {
        toast.classList.add("text-bg-success");
    }
    else {
        toast.classList.add("text-bg-danger");
    }

    bootstrap.Toast.getOrCreateInstance(toast, { delay: 4000 }).show();
}

// pede confirmação; se o usuário clicar em "Sim", chama a função
function pedirConfirmacao(texto, aoConfirmar) {
    let modalEl = document.getElementById("modalConfirmar");
    let modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    let btnSim = document.getElementById("btnSimConfirmar");

    document.getElementById("textoConfirmar").textContent = texto;

    // troca o botão por uma cópia para não acumular cliques antigos
    let novoBtn = btnSim.cloneNode(true);
    btnSim.parentNode.replaceChild(novoBtn, btnSim);

    novoBtn.addEventListener("click", function () {
        modal.hide();
        aoConfirmar();
    });

    modal.show();
}
