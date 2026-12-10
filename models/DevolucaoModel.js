const Database = require("../db/database");
const ItemDevolucaoModel = require("./ItemDevolucaoModel");

const conexao = new Database();

// Efetuar Devolução: desistência da compra, o produto volta ao estoque
class DevolucaoModel {

    #id_devolucao;
    #id_pedido;
    #id_funcionario;
    #motivo;
    #status;
    #data_devolucao;
    #itens;
    #nome_funcionario;
    #nome_cliente;
    #qtd_total;
    #valor_total;

    constructor(id_devolucao = 0, id_pedido = 0,
        id_funcionario = 0, itens = []) {
        this.#id_devolucao = id_devolucao;
        this.#id_pedido = id_pedido;
        this.#id_funcionario = id_funcionario;
        this.#motivo = ItemDevolucaoModel.MOTIVO;
        this.#itens = itens;
        this.#status = "";
        this.#data_devolucao = "";
        this.#nome_funcionario = "";
        this.#nome_cliente = "";
        this.#qtd_total = 0;
        this.#valor_total = 0;
    }

    // status do pedido que aceita devolução
    static STATUS_CONCLUIDO = ["entregue", "pago", "concluído"];

    static pedidoConcluido(status) {
        return DevolucaoModel.STATUS_CONCLUIDO
            .includes(String(status || "").toLowerCase());
    }

    get id_devolucao() { return this.#id_devolucao; }
    set id_devolucao(v) { this.#id_devolucao = v; }

    get id_pedido() { return this.#id_pedido; }
    set id_pedido(v) { this.#id_pedido = v; }

    get id_funcionario() { return this.#id_funcionario; }
    set id_funcionario(v) { this.#id_funcionario = v; }

    get motivo() { return this.#motivo; }
    set motivo(v) { this.#motivo = v; }

    get status() { return this.#status; }
    set status(v) { this.#status = v; }

    get data_devolucao() { return this.#data_devolucao; }
    set data_devolucao(v) { this.#data_devolucao = v; }

    get itens() { return this.#itens; }
    set itens(v) { this.#itens = v; }

    get nome_funcionario() { return this.#nome_funcionario; }
    set nome_funcionario(v) { this.#nome_funcionario = v; }

    get nome_cliente() { return this.#nome_cliente; }
    set nome_cliente(v) { this.#nome_cliente = v; }

    get qtd_total() { return this.#qtd_total; }
    set qtd_total(v) { this.#qtd_total = v; }

    // valor (preço de venda) dos itens que voltaram
    get valor_total() { return this.#valor_total; }
    set valor_total(v) { this.#valor_total = v; }

    // Erro de regra: a mensagem vai para a tela
    static erro(mensagem) {
        let e = new Error(mensagem);
        e.mensagemUsuario = mensagem;
        throw e;
    }

    // Grava a devolução em UMA transação
    async gravar() {

        let dev = this;

        return await conexao.ExecutaTransacao(
            async function (executar) {

                // FOR UPDATE no pedido: duas devoluções do mesmo pedido não rodam ao mesmo tempo
                let pedidos = await executar(
                    `SELECT id_pedido, status
                       FROM tb_pedido
                      WHERE id_pedido = ?
                        FOR UPDATE`,
                    [dev.id_pedido]
                );

                if (pedidos.length == 0) {
                    DevolucaoModel.erro("Pedido não encontrado.");
                }

                if (!DevolucaoModel.pedidoConcluido(
                    pedidos[0].status)) {
                    DevolucaoModel.erro(
                        "Só é possível devolver itens de " +
                        "pedidos pagos ou entregues.");
                }

                let r = await executar(
                    `INSERT INTO tb_devolucao
                       (id_pedido, id_funcionario, motivo, status)
                     VALUES (?, ?, ?, 'CONCLUIDA')`,
                    [dev.id_pedido, dev.id_funcionario, dev.motivo]
                );

                let idDevolucao = r.insertId;

                for (let i = 0; i < dev.itens.length; i++) {

                    let item = dev.itens[i];
                    let n = "Item " + (i + 1) + ": ";

                    // item do pedido + lote, travados até o fim da transação
                    let rows = await executar(
                        `SELECT ip.itens_qntd,
                                p.nome,
                                l.numero_lote,
                                l.quantidade_atual,
                                l.quantidade_inicial,
                                (l.data_validade < CURDATE())
                                  AS vencido
                           FROM tb_item_pedido ip
                          INNER JOIN tb_produto p
                             ON p.id_produto = ip.id_produto
                          INNER JOIN tb_lote l
                             ON l.id_lote = ip.id_lote
                          WHERE ip.id_pedido = ?
                            AND ip.id_produto = ?
                            AND ip.id_lote = ?
                            FOR UPDATE`,
                        [dev.id_pedido, item.id_produto,
                        item.id_lote]
                    );

                    if (rows.length == 0) {
                        DevolucaoModel.erro(
                            n + "o item não faz parte " +
                            "deste pedido.");
                    }

                    let linha = rows[0];
                    let nome = linha.nome + " (lote " +
                        linha.numero_lote + ")";

                    if (Number(linha.vencido) == 1) {
                        DevolucaoModel.erro(
                            n + "o lote de " + nome +
                            " está vencido: o produto não pode " +
                            "voltar ao estoque.");
                    }

                    // quanto desse item já foi devolvido em devoluções anteriores do pedido
                    let jaDevolvido = await executar(
                        `SELECT COALESCE(SUM(idv.itens_qntd), 0)
                                  AS total
                           FROM tb_item_devolucao idv
                          INNER JOIN tb_devolucao d
                             ON d.id_devolucao = idv.id_devolucao
                          WHERE d.id_pedido = ?
                            AND idv.id_produto = ?
                            AND idv.id_lote = ?`,
                        [dev.id_pedido, item.id_produto,
                        item.id_lote]
                    );

                    let disponivel = Number(linha.itens_qntd) -
                        Number(jaDevolvido[0].total);

                    if (item.quantidade > disponivel) {
                        DevolucaoModel.erro(
                            n + "a quantidade de " + nome +
                            " passa do que ainda pode ser " +
                            "devolvido (" + disponivel + ").");
                    }

                    // o lote não pode passar da quantidade que entrou na compra
                    let inicial = Number(linha.quantidade_inicial);

                    if (inicial > 0 &&
                        Number(linha.quantidade_atual) +
                        item.quantidade > inicial) {
                        DevolucaoModel.erro(
                            n + "o lote " + nome +
                            " ficaria acima da quantidade " +
                            "da compra (" + inicial + ").");
                    }

                    await executar(
                        `INSERT INTO tb_item_devolucao
                           (id_devolucao, id_produto, id_lote,
                            itens_qntd, motivo)
                         VALUES (?, ?, ?, ?, ?)`,
                        [idDevolucao, item.id_produto,
                            item.id_lote, item.quantidade,
                            ItemDevolucaoModel.MOTIVO]
                    );

                    // RF_F6: volta para o MESMO lote da venda
                    await executar(
                        `UPDATE tb_lote
                            SET quantidade_atual =
                                quantidade_atual + ?
                          WHERE id_lote = ?`,
                        [item.quantidade, item.id_lote]
                    );

                    // e para o estoque do produto
                    await executar(
                        `UPDATE tb_produto
                            SET qnt = qnt + ?
                          WHERE id_produto = ?`,
                        [item.quantidade, item.id_produto]
                    );
                }

                dev.id_devolucao = idDevolucao;
                return idDevolucao;
            }
        );
    }

    // Pedidos que ainda têm itens para devolver (pagos ou entregues), com o nome do cliente
    async listarPedidosDevolviveis() {

        let sql = `
            SELECT pe.id_pedido, pe.status, pe.valor_total,
                   DATE_FORMAT(pe.data_pedido, '%d/%m/%Y')
                     AS data_br,
                   COALESCE(pf.nome, pj.nome_fantasia,
                            pj.razao_social) AS cliente
              FROM tb_pedido pe
              LEFT JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = pe.id_pessoa
              LEFT JOIN tb_pessoa_juridica pj
                ON pj.id_pessoa = pe.id_pessoa
             WHERE LOWER(pe.status) IN ('pago', 'entregue', 'concluído')
               AND (SELECT COALESCE(SUM(ip.itens_qntd), 0)
                      FROM tb_item_pedido ip
                     WHERE ip.id_pedido = pe.id_pedido
                       AND EXISTS (SELECT 1 FROM tb_item_compra ic
                                    WHERE ic.id_lote = ip.id_lote))
                 > (SELECT COALESCE(SUM(idv.itens_qntd), 0)
                      FROM tb_item_devolucao idv
                     INNER JOIN tb_devolucao d
                        ON d.id_devolucao = idv.id_devolucao
                     WHERE d.id_pedido = pe.id_pedido
                       AND EXISTS (SELECT 1 FROM tb_item_compra ic
                                    WHERE ic.id_lote = idv.id_lote))
             ORDER BY pe.id_pedido DESC
        `;

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push({
                id_pedido: rows[i]["id_pedido"],
                status: rows[i]["status"],
                data_br: rows[i]["data_br"],
                cliente: rows[i]["cliente"] || "-",
                valor_total: Number(rows[i]["valor_total"])
            });
        }

        return lista;
    }

    // Itens do pedido com o quanto ainda pode ser devolvido
    async listarItensDevolviveis(id_pedido) {

        let sql = `
            SELECT ip.id_produto, ip.id_lote,
                   p.nome, l.numero_lote,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   (l.data_validade < CURDATE()) AS vencido,
                   ip.itens_qntd AS comprado,
                   ip.item_valorUnitario AS valor_unitario,
                   COALESCE((
                       SELECT SUM(idv.itens_qntd)
                         FROM tb_item_devolucao idv
                        INNER JOIN tb_devolucao d
                           ON d.id_devolucao = idv.id_devolucao
                        WHERE d.id_pedido = ip.id_pedido
                          AND idv.id_produto = ip.id_produto
                          AND idv.id_lote = ip.id_lote
                   ), 0) AS devolvido
              FROM tb_item_pedido ip
             INNER JOIN tb_produto p
                ON p.id_produto = ip.id_produto
             INNER JOIN tb_lote l
                ON l.id_lote = ip.id_lote
             WHERE ip.id_pedido = ?
               AND EXISTS (SELECT 1 FROM tb_item_compra ic
                            WHERE ic.id_lote = ip.id_lote)
             ORDER BY p.nome, l.numero_lote
        `;

        let rows = await conexao.ExecutaComando(sql, [id_pedido]);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push({
                id_produto: row["id_produto"],
                id_lote: row["id_lote"],
                nome: row["nome"],
                numero_lote: row["numero_lote"],
                validade_br: row["validade_br"] || "-",
                vencido: Number(row["vencido"]) == 1,
                comprado: Number(row["comprado"]),
                devolvido: Number(row["devolvido"]),
                valor_unitario: Number(row["valor_unitario"])
            });
        }

        return lista;
    }

    // Histórico de devoluções (mais recentes primeiro)
    async listarDevolucoes() {

        let sql = `
            SELECT d.id_devolucao, d.id_pedido, d.motivo,
                   d.status,
                   DATE_FORMAT(d.data_devolucao,
                               '%d/%m/%Y %H:%i') AS data_br,
                   f.nome AS funcionario,
                   COALESCE(pf.nome, pj.nome_fantasia,
                            pj.razao_social) AS cliente,
                   COALESCE(SUM(idv.itens_qntd), 0) AS qtd_total,
                   COALESCE(SUM(idv.itens_qntd
                                * ip.item_valorUnitario), 0)
                     AS valor_total
              FROM tb_devolucao d
              LEFT JOIN tb_pessoa_fisica f
                ON f.id_pessoa = d.id_funcionario
              LEFT JOIN tb_pedido pe
                ON pe.id_pedido = d.id_pedido
              LEFT JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = pe.id_pessoa
              LEFT JOIN tb_pessoa_juridica pj
                ON pj.id_pessoa = pe.id_pessoa
              LEFT JOIN tb_item_devolucao idv
                ON idv.id_devolucao = d.id_devolucao
              LEFT JOIN tb_item_pedido ip
                ON ip.id_pedido = d.id_pedido
               AND ip.id_produto = idv.id_produto
               AND ip.id_lote = idv.id_lote
             GROUP BY d.id_devolucao, d.id_pedido, d.motivo,
                      d.status, d.data_devolucao, f.nome,
                      pf.nome, pj.nome_fantasia, pj.razao_social
             ORDER BY d.data_devolucao DESC, d.id_devolucao DESC
        `;

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let d = new DevolucaoModel(
                row["id_devolucao"], row["id_pedido"]);
            d.motivo = row["motivo"] || "";
            d.status = row["status"];
            d.data_devolucao = row["data_br"];
            d.nome_funcionario = row["funcionario"] || "-";
            d.nome_cliente = row["cliente"] || "-";
            d.qtd_total = Number(row["qtd_total"]);
            d.valor_total = Number(row["valor_total"]);

            lista.push(d);
        }

        return lista;
    }

    // Itens de uma devolução
    async listarItens(id_devolucao) {

        let sql = `
            SELECT idv.id_produto, idv.id_lote,
                   p.nome, l.numero_lote,
                   idv.itens_qntd, idv.motivo,
                   idv.observacao
              FROM tb_item_devolucao idv
             INNER JOIN tb_produto p
                ON p.id_produto = idv.id_produto
             INNER JOIN tb_lote l
                ON l.id_lote = idv.id_lote
             WHERE idv.id_devolucao = ?
             ORDER BY p.nome, l.numero_lote
        `;

        let rows = await conexao.ExecutaComando(
            sql, [id_devolucao]
        );

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push(new ItemDevolucaoModel(
                row["id_produto"],
                row["id_lote"],
                row["nome"],
                row["numero_lote"],
                Number(row["itens_qntd"]),
                row["motivo"],
                row["observacao"] || ""
            ));
        }

        return lista;
    }
}

module.exports = DevolucaoModel;
