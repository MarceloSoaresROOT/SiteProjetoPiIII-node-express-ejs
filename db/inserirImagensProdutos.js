// -------------------------------------------------
// Grava as fotos dos produtos que estão SEM IMAGEM.
//
// Como rodar (na pasta do projeto, só uma vez):
//     node db/inserirImagensProdutos.js
//
// As fotos ficam em public/imagens-produtos/catalogo.
// Só grava em produto que está com a imagem vazia:
// produto que já tem foto não é alterado.
// -------------------------------------------------
const fs = require("fs");
const path = require("path");
const Database = require("./database");

const conexao = new Database();

// nome do produto no banco  ->  arquivo da foto
const fotos = [
    { produto: "Banana Prata", arquivo: "banana-prata.jpg" },
    { produto: "Cenoura", arquivo: "cenoura.jpg" },
    { produto: "Maçã Gala", arquivo: "maca-gala.jpg" },
    { produto: "Rúcula", arquivo: "rucula.jpg" },
    { produto: "Tomate italiano", arquivo: "tomate-italiano.jpg" }
];

async function inserirImagens() {

    let pasta = path.join(__dirname, "..", "public",
        "imagens-produtos", "catalogo");

    for (let i = 0; i < fotos.length; i++) {

        let caminho = path.join(pasta, fotos[i].arquivo);

        if (!fs.existsSync(caminho)) {
            console.log("Foto não encontrada: " + fotos[i].arquivo);
            continue;
        }

        // lê a foto como bytes (é assim que a coluna prd_imagem guarda)
        let imagem = fs.readFileSync(caminho);

        let sql = `update tb_produto
                      set prd_imagem = ?
                    where lower(nome) = lower(?)
                      and prd_imagem is null`;

        let valores = [imagem, fotos[i].produto];

        let ok = await conexao.ExecutaComandoNonQuery(sql, valores);

        if (ok) {
            console.log("OK: foto gravada em " + fotos[i].produto);
        }
        else {
            console.log("Nada alterado em " + fotos[i].produto +
                " (nome diferente no banco ou já tem foto)");
        }
    }
}

inserirImagens()
    .then(function () {
        console.log("Fim.");
        process.exit(0);
    })
    .catch(function (erro) {
        console.log("Erro ao gravar as imagens:", erro.message);
        process.exit(1);
    });
