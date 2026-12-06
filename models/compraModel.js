const Database = require("../db/database");
const ItemCompraModel = require("./itemCompraModel");

const conexao = new Database();

// Caso de uso Efetuar Compra (RF_F8 + RF_F6)
// Uma compra é feita por um FUNCIONÁRIO junto a um
// FORNECEDOR e traz um ou mais itens. Cada item
// cria um LOTE novo e soma no estoque do produto.
class CompraModel {

    #id_compra;
    #id_fornecedor;
    #id_funcionario;
    #data_compra;
    #valor_total;
    #status;
    #itens;
    #nome_fornecedor;
    #nome_funcionario;
    #qtd_itens;

    constructor(id_compra = 0, id_fornecedor = 0,
                id_funcionario = 0, itens = []) {
        this.#id_compra = id_compra;
        this.#id_fornecedor = id_fornecedor;
        this.#id_funcionario = id_funcionario;
        this.#itens = itens;
        this.#data_compra = "";
        this.#valor_total = 0;
        this.#status = "REGISTRADA";
        this.#nome_fornecedor = "";
        this.#nome_funcionario = "";
        this.#qtd_itens = 0;
    }

    get id_compra() { return this.#id_compra; }
    set id_compra(v) { this.#id_compra = v; }

    get id_fornecedor() { return this.#id_fornecedor; }
    set id_fornecedor(v) { this.#id_fornecedor = v; }

    get id_funcionario() { return this.#id_funcionario; }
    set id_funcionario(v) { this.#id_funcionario = v; }

    get data_compra() { return this.#data_compra; }
    set data_compra(v) { this.#data_compra = v; }

    get valor_total() { return this.#valor_total; }
    set valor_total(v) { this.#valor_total = v; }

    get status() { return this.#status; }
    set status(v) { this.#status = v; }

    get itens() { return this.#itens; }
    set itens(v) { this.#itens = v; }

    get nome_fornecedor() { return this.#nome_fornecedor; }
    set nome_fornecedor(v) { this.#nome_fornecedor = v; }

    get nome_funcionario() { return this.#nome_funcionario; }
    set nome_funcionario(v) { this.#nome_funcionario = v; }

    get qtd_itens() { return this.#qtd_itens; }
    set qtd_itens(v) { this.#qtd_itens = v; }

    // Soma dos subtotais (quantidade x custo)
    calcularTotal() {
        let total = 0;
        for (let i = 0; i < this.#itens.length; i++) {
            total += this.#itens[i].subtotal();
        }
        return Math.round(total * 100) / 100;
    }

    // -------------------------------------------------
    // Grava a compra inteira em UMA transação:
    //  1) tb_compra
    //  2) para cada item:
    //     - confere se o lote já existe p/ o produto
    //     - cria o lote (tb_lote)
    //     - grava o item (tb_item_compra)
    //     - soma no estoque do produto (tb_produto)
    // Se qualquer passo falhar, NADA é gravado.
    // Retorna o id da compra criada.
    // -------------------------------------------------
    async gravar() {

        let compra = this;
        compra.valor_total = compra.calcularTotal();

        return await conexao.ExecutaTransacao(
            async function (executar) {

                let r = await executar(
                    `INSERT INTO tb_compra
                       (id_pessoa, id_funcionario,
                        valor_total, status)
                     VALUES (?, ?, ?, 'REGISTRADA')`,
                    [compra.id_fornecedor,
                     compra.id_funcionario,
                     compra.valor_total]
                );

                let idCompra = r.insertId;

                for (let i = 0; i < compra.itens.length; i++) {

                    let item = compra.itens[i];

                    // Produto existe? Lote já existe?
                    let busca = await executar(
                        `SELECT p.nome, l.id_lote
                           FROM tb_produto p
                           LEFT JOIN tb_lote l
                             ON l.id_produto = p.id_produto
                            AND l.numero_lote = ?
                          WHERE p.id_produto = ?`,
                        [item.numero_lote, item.id_produto]
                    );

                    if (busca.length == 0) {
                        let erro = new Error("Produto inexistente");
                        erro.mensagemUsuario =
                            "Item " + (i + 1) +
                            ": produto não encontrado.";
                        throw erro;
                    }

                    if (busca[0].id_lote != null) {
                        let erro = new Error("Lote repetido");
                        erro.mensagemUsuario =
                            "Item " + (i + 1) + ": o lote " +
                            item.numero_lote +
                            " já existe para o produto " +
                            busca[0].nome + ".";
                        throw erro;
                    }

                    // cria o lote
                    let rl = await executar(
                        `INSERT INTO tb_lote
                           (numero_lote, data_validade,
                            quantidade_atual,
                            quantidade_inicial, id_produto)
                         VALUES (?, ?, ?, ?, ?)`,
                        [item.numero_lote,
                         item.data_validade,
                         item.quantidade,
                         item.quantidade,
                         item.id_produto]
                    );

                    let idLote = rl.insertId;
                    item.id_lote = idLote;

                    // grava o item (custo UNITÁRIO)
                    await executar(
                        `INSERT INTO tb_item_compra
                           (id_compra, id_produto, id_lote,
                            itens_qntd, itens_valor)
                         VALUES (?, ?, ?, ?, ?)`,
                        [idCompra, item.id_produto, idLote,
                         item.quantidade,
                         item.custo_unitario]
                    );

                    // RF_F6 - Atualizar Estoque
                    await executar(
                        `UPDATE tb_produto
                            SET qnt = qnt + ?
                          WHERE id_produto = ?`,
                        [item.quantidade, item.id_produto]
                    );
                }

                compra.id_compra = idCompra;
                return idCompra;
            }
        );
    }

    // Lista as compras já registradas (mais recentes
    // primeiro), com fornecedor, funcionário e
    // quantidade de itens
    async listarCompras() {

        let sql = `
            SELECT c.id_compra, c.id_pessoa,
                   c.id_funcionario, c.valor_total,
                   c.status,
                   DATE_FORMAT(c.data_compra,
                               '%d/%m/%Y %H:%i')
                     AS data_br,
                   COALESCE(pj.nome_fantasia,
                            pj.razao_social)
                     AS fornecedor,
                   pf.nome AS funcionario,
                   (SELECT COUNT(*)
                      FROM tb_item_compra ic
                     WHERE ic.id_compra = c.id_compra)
                     AS qtd_itens
              FROM tb_compra c
             INNER JOIN tb_pessoa_juridica pj
                ON pj.id_pessoa = c.id_pessoa
             INNER JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = c.id_funcionario
             ORDER BY c.data_compra DESC, c.id_compra DESC
        `;

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let compra = new CompraModel(
                row["id_compra"],
                row["id_pessoa"],
                row["id_funcionario"]
            );
            compra.data_compra = row["data_br"];
            compra.valor_total = Number(row["valor_total"]);
            compra.status = row["status"];
            compra.nome_fornecedor = row["fornecedor"];
            compra.nome_funcionario = row["funcionario"];
            compra.qtd_itens = Number(row["qtd_itens"]);

            lista.push(compra);
        }

        return lista;
    }

    // Itens (lotes) de uma compra
    async listarItens(id_compra) {

        let sql = `
            SELECT ic.id_produto, p.nome,
                   ic.id_lote, l.numero_lote,
                   DATE_FORMAT(l.data_validade,
                               '%d/%m/%Y')
                     AS validade_br,
                   ic.itens_qntd, ic.itens_valor
              FROM tb_item_compra ic
             INNER JOIN tb_produto p
                ON p.id_produto = ic.id_produto
             INNER JOIN tb_lote l
                ON l.id_lote = ic.id_lote
             WHERE ic.id_compra = ?
             ORDER BY p.nome, l.numero_lote
        `;

        let rows = await conexao.ExecutaComando(
            sql, [id_compra]
        );

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push(new ItemCompraModel(
                row["id_produto"],
                row["nome"],
                row["id_lote"],
                row["numero_lote"],
                row["validade_br"],
                Number(row["itens_qntd"]),
                Number(row["itens_valor"])
            ));
        }

        return lista;
    }

    // Fornecedores ativos (pessoa jurídica)
    // para o <select> da tela
    async listarFornecedores() {

        let sql = `
            SELECT pj.id_pessoa,
                   COALESCE(pj.nome_fantasia,
                            pj.razao_social) AS nome,
                   pj.cnpj
              FROM tb_pessoa_juridica pj
             INNER JOIN tb_pessoa p
                ON p.id_pessoa = pj.id_pessoa
             WHERE p.ativo = 'S'
             ORDER BY nome
        `;

        return await conexao.ExecutaComando(sql);
    }

    // Produtos que podem ser comprados
    // (não lista os marcados como inativos 'N')
    async listarProdutos() {

        let sql = `
            SELECT p.id_produto, p.nome,
                   m.nome AS marca
              FROM tb_produto p
             INNER JOIN tb_marca m
                ON m.id_marca = p.id_marca
             WHERE p.ativo IS NULL
                OR p.ativo <> 'N'
             ORDER BY p.nome
        `;

        return await conexao.ExecutaComando(sql);
    }
}

module.exports = CompraModel;
