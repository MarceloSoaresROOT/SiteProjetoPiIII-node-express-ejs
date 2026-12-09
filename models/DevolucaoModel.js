const Database = require("../db/database");
const ItemDevolucaoModel = require("./ItemDevolucaoModel");

const conexao = new Database();

// Caso de uso Efetuar Devolução (feita pelo cliente em "Meus pedidos")
//
// - só pedidos concluídos (Entregue) aceitam devolução
// - o cliente escolhe os ITENS do pedido, a quantidade e o motivo
// - cada item volta para o MESMO lote em que foi comprado
//   (o lote vem de tb_item_pedido, nunca da tela)
// - motivo "Defeito": o item NÃO volta ao estoque; é registrado
//   direto em tb_descarte / tb_item_descarte (motivo "Avaria")
// - demais motivos: o item volta ao lote (tb_lote.quantidade_atual)
//   e ao estoque do produto (tb_produto.qnt)
// - tudo numa transação: se qualquer item falhar, NADA é gravado
class DevolucaoModel {

    #id_devolucao;
    #id_pedido;
    #motivo;
    #status;
    #data_devolucao;
    #itens;
    #qtd_estoque;
    #qtd_descarte;

    constructor(id_devolucao = 0, id_pedido = 0, motivo = "", itens = []) {
        this.#id_devolucao = id_devolucao;
        this.#id_pedido = id_pedido;
        this.#motivo = motivo;
        this.#itens = itens;
        this.#status = "";
        this.#data_devolucao = null;
        this.#qtd_estoque = 0;
        this.#qtd_descarte = 0;
    }

    // status do pedido que aceita devolução
    static STATUS_CONCLUIDO = ["entregue", "pago", "concluído"];

    // funcionário "do sistema": é quem aparece como responsável
    // pelo descarte que nasce de uma devolução com defeito
    // (tb_descarte.id_funcionario é obrigatório)
    static MATRICULA_SISTEMA = "F0001";

    static pedidoConcluido(status) {
        return DevolucaoModel.STATUS_CONCLUIDO
            .includes(String(status || "").toLowerCase());
    }

    get id_devolucao() { return this.#id_devolucao; }
    set id_devolucao(v) { this.#id_devolucao = v; }

    get id_pedido() { return this.#id_pedido; }
    set id_pedido(v) { this.#id_pedido = v; }

    get motivo() { return this.#motivo; }
    set motivo(v) { this.#motivo = v; }

    get status() { return this.#status; }
    set status(v) { this.#status = v; }

    get data_devolucao() { return this.#data_devolucao; }
    set data_devolucao(v) { this.#data_devolucao = v; }

    get itens() { return this.#itens; }
    set itens(v) { this.#itens = v; }

    // quantos itens voltaram ao estoque / foram para o descarte
    // (preenchido depois do gravar)
    get qtd_estoque() { return this.#qtd_estoque; }
    set qtd_estoque(v) { this.#qtd_estoque = v; }

    get qtd_descarte() { return this.#qtd_descarte; }
    set qtd_descarte(v) { this.#qtd_descarte = v; }

    // Erro de regra: a mensagem vai para a tela
    static erro(mensagem) {
        let e = new Error(mensagem);
        e.mensagemUsuario = mensagem;
        throw e;
    }

    // -------------------------------------------------
    // Grava a devolução em UMA transação:
    //  1) trava o pedido e confere se está concluído
    //  2) tb_devolucao (data/hora automática)
    //  3) para cada item:
    //     - confere se o item é do pedido e quanto ainda
    //       pode ser devolvido (comprado - já devolvido)
    //     - grava em tb_item_devolucao
    //     - Defeito  -> guarda para o descarte
    //     - Outros   -> soma no lote certo e no produto
    //  4) se teve defeito: tb_descarte + tb_item_descarte
    //     (o item já saiu do estoque na venda, por isso
    //      aqui NÃO se mexe no estoque de novo)
    // -------------------------------------------------
    async gravar() {

        let dev = this;

        return await conexao.ExecutaTransacao(
            async function (executar) {

                // FOR UPDATE no pedido: duas devoluções do
                // mesmo pedido não rodam ao mesmo tempo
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
                        "pedidos concluídos.");
                }

                let r = await executar(
                    `INSERT INTO tb_devolucao
                       (id_pedido, motivo)
                     VALUES (?, ?)`,
                    [dev.id_pedido,
                     dev.motivo == "" ? null : dev.motivo]
                );

                let idDevolucao = r.insertId;
                let defeitos = [];
                let qtdEstoque = 0;

                for (let i = 0; i < dev.itens.length; i++) {

                    let item = dev.itens[i];
                    let n = "Item " + (i + 1) + ": ";

                    // item do pedido + lote + produto, travados
                    // até o fim da transação
                    let rows = await executar(
                        `SELECT ip.itens_qntd,
                                p.nome,
                                l.numero_lote,
                                l.quantidade_atual,
                                l.quantidade_inicial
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

                    // quanto desse item já foi devolvido
                    // em devoluções anteriores do pedido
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

                    await executar(
                        `INSERT INTO tb_item_devolucao
                           (id_devolucao, id_produto, id_lote,
                            itens_qntd, motivo, observacao)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [idDevolucao, item.id_produto,
                         item.id_lote, item.quantidade,
                         item.motivo,
                         item.observacao == ""
                             ? null : item.observacao]
                    );

                    if (item.motivo ==
                        ItemDevolucaoModel.MOTIVO_DEFEITO) {

                        // defeito: não volta ao estoque,
                        // vai direto para o descarte
                        defeitos.push(item);
                    }
                    else {

                        // o lote não pode passar da quantidade
                        // cadastrada na compra
                        let inicial = Number(
                            linha.quantidade_inicial);

                        if (inicial > 0 &&
                            Number(linha.quantidade_atual) +
                            item.quantidade > inicial) {
                            DevolucaoModel.erro(
                                n + "o lote " + nome +
                                " ficaria acima da quantidade " +
                                "cadastrada (" + inicial + ").");
                        }

                        // volta para o MESMO lote da compra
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

                        qtdEstoque++;
                    }
                }

                // itens com defeito: descarte direto
                if (defeitos.length > 0) {

                    let func = await executar(
                        `SELECT id_pessoa
                           FROM tb_pessoa_fisica
                          WHERE matricula = ?
                          LIMIT 1`,
                        [DevolucaoModel.MATRICULA_SISTEMA]
                    );

                    if (func.length == 0) {
                        DevolucaoModel.erro(
                            "Não foi possível enviar o item " +
                            "com defeito para o descarte " +
                            "(funcionário do sistema, matrícula " +
                            DevolucaoModel.MATRICULA_SISTEMA +
                            ", não cadastrado).");
                    }

                    let d = await executar(
                        `INSERT INTO tb_descarte
                           (id_funcionario, motivo)
                         VALUES (?, ?)`,
                        [func[0].id_pessoa,
                         "Devolução nº " + idDevolucao +
                         " - produto com defeito"]
                    );

                    for (let i = 0; i < defeitos.length; i++) {

                        let item = defeitos[i];

                        await executar(
                            `INSERT INTO tb_item_descarte
                               (id_descarte, id_produto, id_lote,
                                itens_qntd, motivo, observacao)
                             VALUES (?, ?, ?, ?, ?, ?)`,
                            [d.insertId, item.id_produto,
                             item.id_lote, item.quantidade,
                             "Avaria",
                             item.observacao != ""
                                 ? item.observacao
                                 : "Defeito informado na " +
                                   "devolução nº " + idDevolucao]
                        );
                    }
                }

                dev.id_devolucao = idDevolucao;
                dev.qtd_estoque = qtdEstoque;
                dev.qtd_descarte = defeitos.length;

                return idDevolucao;
            }
        );
    }

    // Itens do pedido com o quanto ainda pode ser devolvido
    // (a tela usa para montar a lista e limitar a quantidade)
    async listarItensDevolviveis(id_pedido) {

        let sql = `
            SELECT ip.id_produto, ip.id_lote,
                   p.nome, l.numero_lote,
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
                comprado: Number(row["comprado"]),
                devolvido: Number(row["devolvido"]),
                valor_unitario: Number(row["valor_unitario"])
            });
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

    // monta a lista de devoluções (com os itens) a partir das linhas
    async #montarLista(rows) {

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let d = new DevolucaoModel(
                row["id_devolucao"],
                row["id_pedido"],
                row["motivo"] || ""
            );
            d.data_devolucao = row["data_devolucao"];
            d.status = row["status"];
            d.itens = await this.listarItens(row["id_devolucao"]);

            lista.push(d);
        }

        return lista;
    }

    // Devoluções de um pedido (aparecem na tela de devolução)
    async listarPorPedido(id_pedido) {

        let rows = await conexao.ExecutaComando(
            `SELECT id_devolucao, id_pedido, data_devolucao,
                    motivo, status
               FROM tb_devolucao
              WHERE id_pedido = ?
              ORDER BY data_devolucao DESC, id_devolucao DESC`,
            [id_pedido]
        );

        return await this.#montarLista(rows);
    }

    // Devoluções de um cliente (aba "Devoluções" do perfil)
    async listarPorPessoa(id_pessoa) {

        let rows = await conexao.ExecutaComando(
            `SELECT d.id_devolucao, d.id_pedido, d.data_devolucao,
                    d.motivo, d.status
               FROM tb_devolucao d
              INNER JOIN tb_pedido p
                 ON p.id_pedido = d.id_pedido
              WHERE p.id_pessoa = ?
              ORDER BY d.data_devolucao DESC, d.id_devolucao DESC`,
            [id_pessoa]
        );

        return await this.#montarLista(rows);
    }
}

module.exports = DevolucaoModel;
