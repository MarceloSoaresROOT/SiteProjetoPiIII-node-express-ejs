document.addEventListener("DOMContentLoaded", function () {

    var btnGravar = document.getElementById("btnSalvarProduto");

    btnGravar.addEventListener("click", alterarProduto);

    let inputArquivo = document.getElementById("inputImagem");

    if (inputArquivo) {
        inputArquivo.addEventListener("change", carregarPrevia);
    }
});

function carregarPrevia() {
    if (this.files.length > 0) {
        let img = document.getElementById("previaImagem");
        let urlImg = URL.createObjectURL(this.files[0]);

        img.src = urlImg;
        document.getElementById("divPrevia").style.display = "block";
    }
}

function alterarProduto() {

    var inputId = document.getElementById("idEdicao");
    var inputNome = document.getElementById("novoNome");
    var selCategoria = document.getElementById("novaCategoria");
    var selMarca = document.getElementById("novaMarca");
    var selAtivo = document.getElementById("novoAtivo");
    var inputDescricao = document.getElementById("novaDescricao");
    var inputImagem = document.getElementById("inputImagem");

    // Preço e estoque não são alterados aqui
    if (inputNome.value.trim() != "" && selAtivo.value != "" &&
        selMarca.value > 0 && selCategoria.value > 0) {

        let formData = new FormData();

        formData.append("id", inputId.value);
        formData.append("nome", inputNome.value.trim());
        formData.append("descricao", inputDescricao.value.trim());
        formData.append("id_marca", selMarca.value);
        formData.append("id_categoria", selCategoria.value);
        formData.append("ativo", selAtivo.value);

        if (inputImagem.files.length > 0) {
            formData.append("imagem", inputImagem.files[0]);
        }

        fetch("/produtos/alterar", {
            method: "POST",
            body: formData
        })
            .then(r => r.json())
            .then(r => {
                if (r.ok) {
                    mostrarAviso("Produto alterado!", "sucesso");
                    setTimeout(function () {
                        window.location.href = "/produtos";
                    }, 1200);
                }
                else {
                    mostrarAviso(r.msg || "Erro ao alterar produto.", "erro");
                }
            })
            .catch(e => {
                console.log(e);
                mostrarAviso("Erro de conexão com o servidor.", "erro");
            });

    } else {
        mostrarAviso("Preencha todos os campos obrigatórios.", "erro");
    }
}
