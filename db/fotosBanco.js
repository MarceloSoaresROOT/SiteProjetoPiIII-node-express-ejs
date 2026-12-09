// -------------------------------------------------
// FOTOS DOS PRODUTOS: backup e troca pelas padronizadas
//
// 1) Fazer o backup (não altera nada no banco):
//        node db/fotosBanco.js exportar
//    -> grava cada foto em db/fotos-backup/
//       com o nome  <id>-<nome-do-produto>.jpg
//
// 2) Trocar pelas fotos padronizadas:
//    coloque os arquivos em db/fotos-padronizadas/
//    com o MESMO nome do backup e rode:
//        node db/fotosBanco.js importar
//    -> atualiza só os produtos que têm arquivo lá.
//
// Para desfazer, copie os arquivos do backup para
// db/fotos-padronizadas/ e rode o importar de novo.
// -------------------------------------------------
const fs = require("fs");
const path = require("path");
const Database = require("./database");

const banco = new Database();
const pastaBackup = path.join(__dirname, "fotos-backup");
const pastaNovas = path.join(__dirname, "fotos-padronizadas");

// "Maçã Gala" -> "maca-gala"
function nomeArquivo(texto) {
    return texto.normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

async function exportar() {
    if (!fs.existsSync(pastaBackup)) {
        fs.mkdirSync(pastaBackup);
    }

    let rows = await banco.ExecutaComando(
        `select id_produto, nome, prd_imagem from tb_produto
          where prd_imagem is not null order by id_produto`, []);

    for (let i = 0; i < rows.length; i++) {
        let arquivo = rows[i]["id_produto"] + "-" +
            nomeArquivo(rows[i]["nome"]) + ".jpg";
        fs.writeFileSync(path.join(pastaBackup, arquivo),
            rows[i]["prd_imagem"]);
        console.log("Backup: " + arquivo);
    }
    console.log(rows.length + " foto(s) salvas em db/fotos-backup.");
}

async function importar() {
    if (!fs.existsSync(pastaNovas)) {
        throw new Error("Crie a pasta db/fotos-padronizadas " +
            "com as fotos novas.");
    }

    let arquivos = fs.readdirSync(pastaNovas);
    let total = 0;

    for (let i = 0; i < arquivos.length; i++) {
        // o id vem antes do primeiro "-" no nome do arquivo
        let id = parseInt(arquivos[i].split("-")[0]);
        if (isNaN(id)) {
            console.log("Ignorado (sem id no nome): " + arquivos[i]);
            continue;
        }

        let imagem = fs.readFileSync(path.join(pastaNovas, arquivos[i]));
        let ok = await banco.ExecutaComandoNonQuery(
            "update tb_produto set prd_imagem = ? where id_produto = ?",
            [imagem, id]);

        if (ok) {
            total++;
            console.log("Atualizada: " + arquivos[i]);
        } else {
            console.log("Produto não encontrado: " + arquivos[i]);
        }
    }
    console.log(total + " foto(s) atualizadas.");
}

let acao = process.argv[2];
let tarefa;

if (acao == "exportar") {
    tarefa = exportar();
} else if (acao == "importar") {
    tarefa = importar();
} else {
    console.log("Use: node db/fotosBanco.js exportar | importar");
    process.exit(0);
}

tarefa
    .then(function () {
        process.exit(0);
    })
    .catch(function (erro) {
        console.log("Erro: " + erro.message);
        process.exit(1);
    });
