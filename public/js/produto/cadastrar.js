document.addEventListener("DOMContentLoaded", function () {

    var btnSalvarProduto = document.getElementById("btnSalvarProduto");
    btnSalvarProduto.addEventListener("click", gravarProduto);

    var inputArquivo = document.getElementById("novaImagem");
    inputArquivo.addEventListener("change", carregarPrevia);

    // busca na tabela de produtos (filtra enquanto digita)
    var inputBusca = document.getElementById("buscaProduto");
    if (inputBusca) {
        inputBusca.addEventListener("input", filtrarProdutos);
    }
});

function carregarPrevia() {
    if (this.files.length > 0) {
        let img = document.getElementById("previaImagem");
        img.src = URL.createObjectURL(this.files[0]);
        document.getElementById("divPrevia").style.display = "block";
    }
}

// Mostra só as linhas que têm o texto digitado (nome, descrição, marca ou categoria)
function filtrarProdutos() {
    let texto = document.getElementById("buscaProduto")
        .value.trim().toLowerCase();

    let linhas = document.querySelectorAll(
        "#corpoTabelaProdutos tr"
    );

    for (let i = 0; i < linhas.length; i++) {
        let conteudo = linhas[i].textContent.toLowerCase();

        if (texto == "" || conteudo.indexOf(texto) >= 0) {
            linhas[i].style.display = "";
        } else {
            linhas[i].style.display = "none";
        }
    }
}

function gravarProduto() {

    var inputNome = document.getElementById("novoNome");
    var selCategoria = document.getElementById("novaCategoria");
    var selMarca = document.getElementById("novaMarca");
    var selAtivo = document.getElementById("novoAtivo");
    var inputDescricao = document.getElementById("novaDescricao");
    var inputImagem = document.getElementById("novaImagem");
    var divErro = document.getElementById("erroAdicionarProduto");

    // Preço e estoque não são informados aqui
    if (inputNome.value.trim() != "" && selAtivo.value != "" &&
        selMarca.value > 0 && selCategoria.value > 0) {

        divErro.classList.add("d-none");

        let formData = new FormData();
        formData.append("nome", inputNome.value.trim());
        formData.append("descricao", inputDescricao.value.trim());
        formData.append("id_marca", selMarca.value);
        formData.append("id_categoria", selCategoria.value);
        formData.append("ativo", selAtivo.value);

        if (inputImagem.files.length > 0) {
            formData.append("imagem", inputImagem.files[0]);
        }

        fetch('/produtos/cadastro', {
            method: "POST",
            body: formData
        })
            .then(r => r.json())
            .then(r => {
                if (r.ok) {
                    mostrarAviso("Produto cadastrado!", "sucesso");
                    setTimeout(function () {
                        location.reload();
                    }, 1200);
                } else {
                    mostrarAviso(r.msg || "Erro ao cadastrar produto.", "erro");
                }
            })
            .catch(e => {
                console.log(e);
                mostrarAviso("Erro de conexão com o servidor.", "erro");
            });

    } else {
        divErro.classList.remove("d-none");
    }
}
