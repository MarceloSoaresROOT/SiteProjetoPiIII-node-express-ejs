// -------------------------------------------------
// DADOS DE TESTE: 8 produtos para a vitrine
//
// Como rodar (na pasta do projeto):
//     node db/produtosTeste.js
//
// Usa os MESMOS models das telas do sistema, então
// segue as mesmas regras e transações:
//   1) ProdutoModel.cadastrar()  -> produto (estoque 0)
//   2) CompraModel.gravar()      -> lote + estoque
//   3) PromocaoModel.gravar()    -> oferta de 20%
//
// Produto que JÁ EXISTE (mesmo nome) é completado:
//   - sem foto ............ recebe a foto padronizada
//   - inativo ............. só avisa (ative na tela
//                           de produtos e rode de novo)
//   - sem estoque ou sem
//     lote na validade .... entra na compra de teste
//   - já está na vitrine .. não mexe
// Rodar de novo não duplica nada.
// As fotos ficam em public/imagens-produtos/catalogo.
// -------------------------------------------------
const fs = require("fs");
const path = require("path");
const Database = require("./database");
const ProdutoModel = require("../models/produtoModel");
const CompraModel = require("../models/compraModel");
const ItemCompraModel = require("../models/itemCompraModel");
const PromocaoModel = require("../models/promocaoModel");
const ItemPromocaoModel = require("../models/itemPromocaoModel");

const banco = new Database();

// produto, categoria, preço de venda, se entra na oferta
const produtos = [
    { nome: "Alface Crespa", categoria: "Verduras", preco: 2.99,
      arquivo: "alface.jpg", oferta: true,
      descricao: "Folhas crocantes, colhidas no dia." },
    { nome: "Couve Manteiga", categoria: "Verduras", preco: 3.49,
      arquivo: "couve.jpg", oferta: false,
      descricao: "Maço de couve fresca, ideal para refogar." },
    { nome: "Espinafre", categoria: "Verduras", preco: 3.90,
      arquivo: "espinafre.jpg", oferta: false,
      descricao: "Maço de espinafre, rico em ferro." },
    { nome: "Acelga", categoria: "Verduras", preco: 4.20,
      arquivo: "acelga.jpg", oferta: false,
      descricao: "Acelga fresca para saladas e refogados." },
    { nome: "Repolho Verde", categoria: "Verduras", preco: 5.20,
      arquivo: "repolho.jpg", oferta: true,
      descricao: "Repolho firme, ótimo para saladas." },
    { nome: "Morango", categoria: "Frutas", preco: 8.90,
      arquivo: "morango.jpg", oferta: true,
      descricao: "Bandeja de morangos doces e vermelhos." },
    { nome: "Laranja Pera", categoria: "Frutas", preco: 4.49,
      arquivo: "laranja.jpg", oferta: false,
      descricao: "Laranja suculenta, perfeita para suco." },
    { nome: "Melancia", categoria: "Frutas", preco: 12.90,
      arquivo: "melancia.jpg", oferta: true,
      descricao: "Melancia doce e refrescante." }
];

// data no formato AAAA-MM-DD, hoje + N dias
function dataMaisDias(dias) {
    let d = new Date();
    d.setDate(d.getDate() + dias);
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mes + "-" + dia;
}

// procura um id; se não achar, para o script com uma mensagem
async function buscarId(sql, valores, mensagem) {
    let rows = await banco.ExecutaComando(sql, valores);
    if (rows.length == 0) {
        throw new Error(mensagem);
    }
    return rows[0]["id"];
}

// categoria pelo nome (ou descrição antiga); cria se não existir
async function idCategoria(nome) {
    let rows = await banco.ExecutaComando(
        `select id_categoria as id from tb_categoria
          where lower(nome) = lower(?) or lower(descricao) = lower(?)`,
        [nome, nome]);
    if (rows.length > 0) {
        return rows[0]["id"];
    }
    let id = await banco.ExecutaComandoLastInserted(
        "insert into tb_categoria (nome, descricao) values (?, ?)",
        [nome, nome]);
    console.log("Categoria criada: " + nome);
    return id;
}

// situação de um produto que já existe no banco
async function situacaoProduto(nome) {
    let rows = await banco.ExecutaComando(
        `select p.id_produto, p.nome, p.ativo, p.qnt, p.preco,
                (p.prd_imagem is null) as sem_foto,
                exists (select 1 from tb_lote l
                         where l.id_produto = p.id_produto
                           and l.data_validade >= curdate()
                           and l.quantidade_atual > 0) as tem_lote
           from tb_produto p
          where lower(p.nome) = lower(?)`,
        [nome]);
    if (rows.length == 0) {
        return null;
    }
    return rows[0];
}

async function rodar() {

    let hoje = dataMaisDias(0);
    let pasta = path.join(__dirname, "..", "public",
        "imagens-produtos", "catalogo");

    // marca, fornecedor e funcionário que já existem no banco
    let idMarca = await buscarId(
        "select id_marca as id from tb_marca order by id_marca limit 1",
        [], "Cadastre pelo menos uma marca antes de rodar.");

    let idFornecedor = await buscarId(
        `select p.id_pessoa as id from tb_pessoa p
          inner join tb_pessoa_juridica pj on pj.id_pessoa = p.id_pessoa
          where p.ativo = 'S' order by p.id_pessoa limit 1`,
        [], "Cadastre pelo menos um fornecedor ativo antes de rodar.");

    let idFuncionario = await buscarId(
        `select p.id_pessoa as id from tb_pessoa p
          inner join tb_pessoa_fisica pf on pf.id_pessoa = p.id_pessoa
          where p.ativo = 'S' and pf.matricula is not null
            and pf.matricula <> '' order by p.id_pessoa limit 1`,
        [], "Cadastre pelo menos um funcionário ativo antes de rodar.");

    // ---------- 1) produtos (novos ou completados) ----------
    // "paraComprar" = produtos que vão receber lote e estoque
    let paraComprar = [];

    for (let i = 0; i < produtos.length; i++) {
        let p = produtos[i];
        let imagem = fs.readFileSync(path.join(pasta, p.arquivo));
        let atual = await situacaoProduto(p.nome);

        if (atual == null) {
            // não existe: cadastra
            let categoria = await idCategoria(p.categoria);
            let produto = new ProdutoModel(0, p.nome, p.descricao,
                p.preco, imagem, "S", 0, idMarca, categoria);
            await produto.cadastrar();

            atual = await situacaoProduto(p.nome);
            p.id_produto = atual["id_produto"];
            paraComprar.push(p);
            console.log("Produto cadastrado: " + p.nome);
            continue;
        }

        // já existe: completa o que falta
        p.id_produto = atual["id_produto"];
        p.preco = Number(atual["preco"]); // mantém o preço do banco

        if (atual["sem_foto"] == 1) {
            await banco.ExecutaComandoNonQuery(
                "update tb_produto set prd_imagem = ? where id_produto = ?",
                [imagem, p.id_produto]);
            console.log("Foto colocada: " + p.nome);
        }

        if (atual["ativo"] != "S") {
            console.log("INATIVO, não entra na vitrine: " + p.nome +
                " (ative na tela de produtos e rode de novo)");
            continue;
        }

        if (Number(atual["qnt"]) > 0 && atual["tem_lote"] == 1) {
            console.log("Já está na vitrine: " + p.nome);
            continue;
        }

        paraComprar.push(p);
        console.log("Sem estoque, entra na compra: " + p.nome);
    }

    if (paraComprar.length == 0) {
        console.log("Nenhum produto precisa de compra.");
        return;
    }

    // ---------- 2) compra (cria lote e estoque) ----------
    let validade = dataMaisDias(10);
    let itensCompra = [];

    for (let i = 0; i < paraComprar.length; i++) {
        // id do produto no número do lote: não repete entre produtos
        let numeroLote = "TESTE-" + hoje.replace(/-/g, "") + "-" +
            paraComprar[i].id_produto;
        // custo pago ao fornecedor: 40% do preço de venda
        let custo = Math.round(paraComprar[i].preco * 0.4 * 100) / 100;
        paraComprar[i].numero_lote = numeroLote;
        itensCompra.push(new ItemCompraModel(paraComprar[i].id_produto,
            paraComprar[i].nome, 0, numeroLote, validade, 30, custo));
    }

    let compra = new CompraModel(0, idFornecedor, idFuncionario, itensCompra);
    let idCompra = await compra.gravar();
    console.log("Compra nº " + idCompra + " gravada (lotes e estoque criados).");

    // ---------- 3) promoção de 20% ----------
    let itensPromo = [];
    for (let i = 0; i < paraComprar.length; i++) {
        if (paraComprar[i].oferta) {
            let precoPromo =
                Math.round(paraComprar[i].preco * 0.8 * 100) / 100;
            itensPromo.push(new ItemPromocaoModel(itensCompra[i].id_lote,
                paraComprar[i].id_produto, paraComprar[i].nome,
                paraComprar[i].numero_lote, validade, 10,
                paraComprar[i].preco, precoPromo));
        }
    }

    if (itensPromo.length > 0) {
        let promocao = new PromocaoModel(0, "Semana Saudável", 20,
            hoje, dataMaisDias(6), itensPromo);
        let idPromocao = await promocao.gravar(hoje);
        console.log("Promoção nº " + idPromocao + " gravada com " +
            itensPromo.length + " produto(s).");
    }
}

rodar()
    .then(function () {
        console.log("Fim.");
        process.exit(0);
    })
    .catch(function (erro) {
        console.log("Erro: " + (erro.mensagemUsuario || erro.message));
        process.exit(1);
    });