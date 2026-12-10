const Database = require("../db/database");
const ItemCompraModel = require("./itemCompraModel");

const conexao = new Database();

// Caso de uso Efetuar Compra (RF_F8 + RF_F6)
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

    // Número do lote de uma compra: L + nº com 4 dígitos
    static numeroLote(id_compra) {
        return "L" + String(id_compra).padStart(4, "0");
    }

    // Grava os itens da compra (usado no gravar e no alterar, sempre dentro da transação)
    static async gravarItens(executar, idCompra, itens) {

        let numero = CompraModel.numeroLote(idCompra);

        for (let i = 0; i < itens.length; i++) {
            let item = itens[i];

            let busca = await executar(
                `SELECT nome FROM tb_produto
                  WHERE id_produto = ?`,
                [item.id_produto]
            );

            if (busca.length == 0) {
                let erro = new Error("Produto inexistente");
                erro.mensagemUsuario =
                    "Item " + (i + 1) +
                    ": produto não encontrado.";
                throw erro;
            }

            // lote pendente
            let rl = await executar(
                `INSERT INTO tb_lote
                   (numero_lote, data_validade,
                    quantidade_atual,
                    quantidade_inicial, id_produto)
                 VALUES (?, NULL, 0, 0, ?)`,
                [numero, item.id_produto]
            );

            item.id_lote = rl.insertId;
            item.numero_lote = numero;

            // grava o item (custo UNITÁRIO)
            await executar(
                `INSERT INTO tb_item_compra
                   (id_compra, id_produto, id_lote,
                    itens_qntd, itens_valor)
                 VALUES (?, ?, ?, ?, ?)`,
                [idCompra, item.id_produto, item.id_lote,
                    item.quantidade,
                    item.custo_unitario]
            );
        }
    }

    // Apaga os itens e os lotes pendentes de uma compra
    static async apagarItens(executar, idCompra) {

        let lotes = await executar(
            `SELECT id_lote FROM tb_item_compra
              WHERE id_compra = ?`,
            [idCompra]
        );

        await executar(
            "DELETE FROM tb_item_compra WHERE id_compra = ?",
            [idCompra]
        );

        for (let i = 0; i < lotes.length; i++) {
            await executar(
                `DELETE FROM tb_lote
                  WHERE id_lote = ?
                    AND data_validade IS NULL
                    AND quantidade_atual = 0`,
                [lotes[i].id_lote]
            );
        }
    }

    // Grava uma compra nova em UMA transação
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

                await CompraModel.gravarItens(
                    executar, idCompra, compra.itens);

                compra.id_compra = idCompra;
                return idCompra;
            }
        );
    }

    // Edita uma compra REGISTRADA (fornecedor e itens)
    async alterar() {

        let compra = this;
        compra.valor_total = compra.calcularTotal();

        return await conexao.ExecutaTransacao(
            async function (executar) {

                let atual = await executar(
                    `SELECT status FROM tb_compra
                      WHERE id_compra = ?
                      FOR UPDATE`,
                    [compra.id_compra]
                );

                CompraModel.conferirRegistrada(atual);

                await executar(
                    `UPDATE tb_compra
                        SET id_pessoa = ?, valor_total = ?
                      WHERE id_compra = ?`,
                    [compra.id_fornecedor, compra.valor_total,
                    compra.id_compra]
                );

                await CompraModel.apagarItens(
                    executar, compra.id_compra);

                await CompraModel.gravarItens(
                    executar, compra.id_compra, compra.itens);

                return true;
            }
        );
    }

    // Exclui uma compra REGISTRADA (itens, lotes pendentes e a compra) em UMA transação
    async excluir(id_compra) {

        return await conexao.ExecutaTransacao(
            async function (executar) {

                let atual = await executar(
                    `SELECT status FROM tb_compra
                      WHERE id_compra = ?
                      FOR UPDATE`,
                    [id_compra]
                );

                CompraModel.conferirRegistrada(atual);

                await CompraModel.apagarItens(executar, id_compra);

                await executar(
                    "DELETE FROM tb_compra WHERE id_compra = ?",
                    [id_compra]
                );

                return true;
            }
        );
    }

    // Só compra REGISTRADA pode ser editada, excluída ou ter o lote registrado
    static conferirRegistrada(linhas) {
        if (linhas.length == 0) {
            let erro = new Error("Compra inexistente");
            erro.mensagemUsuario = "Compra não encontrada.";
            throw erro;
        }
        if (linhas[0].status != "REGISTRADA") {
            let erro = new Error("Compra com lote registrado");
            erro.mensagemUsuario =
                "O lote desta compra já foi registrado. " +
                "Ela não pode mais ser alterada.";
            throw erro;
        }
    }

    // Registrar lote: validade e preço de venda de cada produto
    async registrarLote(id_compra, lotes) {

        return await conexao.ExecutaTransacao(
            async function (executar) {

                let atual = await executar(
                    `SELECT status FROM tb_compra
                      WHERE id_compra = ?
                      FOR UPDATE`,
                    [id_compra]
                );

                CompraModel.conferirRegistrada(atual);

                // itens vêm do banco (a quantidade não vem da tela)
                let itens = await executar(
                    `SELECT ic.id_produto, ic.id_lote,
                            ic.itens_qntd, p.nome
                       FROM tb_item_compra ic
                      INNER JOIN tb_produto p
                         ON p.id_produto = ic.id_produto
                      WHERE ic.id_compra = ?`,
                    [id_compra]
                );

                for (let i = 0; i < itens.length; i++) {
                    let item = itens[i];

                    // procura a validade e o preço informados
                    let info = null;
                    for (let j = 0; j < lotes.length; j++) {
                        if (lotes[j].id_produto == item.id_produto) {
                            info = lotes[j];
                        }
                    }

                    if (info == null) {
                        let erro = new Error("Item sem dados");
                        erro.mensagemUsuario =
                            "Informe a validade e o preço de " +
                            item.nome + ".";
                        throw erro;
                    }

                    await executar(
                        `UPDATE tb_lote
                            SET data_validade = ?,
                                quantidade_atual = ?,
                                quantidade_inicial = ?
                          WHERE id_lote = ?`,
                        [info.data_validade, item.itens_qntd,
                        item.itens_qntd, item.id_lote]
                    );

                    await executar(
                        `UPDATE tb_produto
                            SET qnt = qnt + ?, preco = ?
                          WHERE id_produto = ?`,
                        [item.itens_qntd, info.preco_venda,
                        item.id_produto]
                    );
                }

                await executar(
                    `UPDATE tb_compra
                        SET status = 'LOTE REGISTRADO'
                      WHERE id_compra = ?`,
                    [id_compra]
                );

                return true;
            }
        );
    }

    // Uma compra (cabeçalho) pelo id
    async obter(id_compra) {

        let sql = `
            SELECT c.id_compra, c.id_pessoa,
                   c.id_funcionario, c.valor_total,
                   c.status
              FROM tb_compra c
             WHERE c.id_compra = ?
        `;

        let rows = await conexao.ExecutaComando(sql, [id_compra]);

        if (rows.length == 0) {
            return null;
        }

        let compra = new CompraModel(
            rows[0]["id_compra"],
            rows[0]["id_pessoa"],
            rows[0]["id_funcionario"]
        );
        compra.valor_total = Number(rows[0]["valor_total"]);
        compra.status = rows[0]["status"];

        return compra;
    }

    // Lista as compras já registradas, com fornecedor, funcionário e quantidade de itens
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
            SELECT ic.id_produto, p.nome, p.preco,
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

            let item = new ItemCompraModel(
                row["id_produto"],
                row["nome"],
                row["id_lote"],
                row["numero_lote"],
                row["validade_br"] || "",
                Number(row["itens_qntd"]),
                Number(row["itens_valor"])
            );
            // preço de venda atual do produto (sugestão na tela Registrar lote)
            item.preco_venda = Number(row["preco"]);

            lista.push(item);
        }

        return lista;
    }

    // Fornecedores ativos (pessoa jurídica) para o <select> da tela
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
               AND pj.tipo_cadastro = 'FORNECEDOR'
             ORDER BY nome
        `;

        return await conexao.ExecutaComando(sql);
    }

    // Produtos que podem ser comprados (não lista os marcados como inativos 'N')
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
