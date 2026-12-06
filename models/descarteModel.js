const Database = require("../db/database");
const ItemDescarteModel = require("./itemDescarteModel");

const conexao = new Database();

// Caso de uso Efetuar Descarte (RF_F10 + RF_F6)
// O funcionário retira do estoque produtos vencidos,
// avariados ou impróprios. Cada item tira a
// quantidade de UM lote. O descarte não pode ser
// desfeito (fica no histórico).
//
// Prejuízo = quantidade descartada x custo unitário
// pago na compra do lote (tb_item_compra.itens_valor).
class DescarteModel {

    #id_descarte;
    #id_funcionario;
    #observacao_geral;
    #data_descarte;
    #itens;
    #nome_funcionario;
    #qtd_itens;
    #qtd_total;
    #prejuizo;
    #itens_sem_custo;

    constructor(id_descarte = 0, id_funcionario = 0,
                observacao_geral = "", itens = []) {
        this.#id_descarte = id_descarte;
        this.#id_funcionario = id_funcionario;
        this.#observacao_geral = observacao_geral;
        this.#itens = itens;
        this.#data_descarte = "";
        this.#nome_funcionario = "";
        this.#qtd_itens = 0;
        this.#qtd_total = 0;
        this.#prejuizo = 0;
        this.#itens_sem_custo = 0;
    }

    get id_descarte() { return this.#id_descarte; }
    set id_descarte(v) { this.#id_descarte = v; }

    get id_funcionario() { return this.#id_funcionario; }
    set id_funcionario(v) { this.#id_funcionario = v; }

    // gravada em tb_descarte.motivo (regra 5)
    get observacao_geral() { return this.#observacao_geral; }
    set observacao_geral(v) { this.#observacao_geral = v; }

    get data_descarte() { return this.#data_descarte; }
    set data_descarte(v) { this.#data_descarte = v; }

    get itens() { return this.#itens; }
    set itens(v) { this.#itens = v; }

    get nome_funcionario() { return this.#nome_funcionario; }
    set nome_funcionario(v) { this.#nome_funcionario = v; }

    get qtd_itens() { return this.#qtd_itens; }
    set qtd_itens(v) { this.#qtd_itens = v; }

    get qtd_total() { return this.#qtd_total; }
    set qtd_total(v) { this.#qtd_total = v; }

    get prejuizo() { return this.#prejuizo; }
    set prejuizo(v) { this.#prejuizo = v; }

    get itens_sem_custo() { return this.#itens_sem_custo; }
    set itens_sem_custo(v) { this.#itens_sem_custo = v; }

    // -------------------------------------------------
    // Grava o descarte em UMA transação (regra 7):
    //  1) tb_descarte (funcionário logado, data/hora
    //     automática - regra 8)
    //  2) para cada item:
    //     - confere o estoque atual do lote (regra 6)
    //     - grava o item com motivo e observação
    //     - tira do lote e do produto (RF_F6)
    // Se qualquer item falhar, NADA é gravado.
    // -------------------------------------------------
    async gravar() {

        let descarte = this;

        return await conexao.ExecutaTransacao(
            async function (executar) {

                let obs = descarte.observacao_geral;

                let r = await executar(
                    `INSERT INTO tb_descarte
                       (id_funcionario, motivo)
                     VALUES (?, ?)`,
                    [descarte.id_funcionario,
                     obs == "" ? null : obs]
                );

                let idDescarte = r.insertId;

                for (let i = 0; i < descarte.itens.length; i++) {

                    let item = descarte.itens[i];
                    let n = "Item " + (i + 1) + ": ";

                    // FOR UPDATE: trava o lote e o produto
                    // até o fim da transação, para duas
                    // pessoas não descartarem o mesmo
                    // estoque ao mesmo tempo
                    let rows = await executar(
                        `SELECT l.id_lote, l.id_produto,
                                l.numero_lote,
                                l.quantidade_atual,
                                p.nome, p.qnt
                           FROM tb_lote l
                          INNER JOIN tb_produto p
                             ON p.id_produto = l.id_produto
                          WHERE l.id_lote = ?
                            FOR UPDATE`,
                        [item.id_lote]
                    );

                    if (rows.length == 0) {
                        DescarteModel.erro(
                            n + "lote não encontrado.");
                    }

                    let lote = rows[0];
                    let nome = lote.nome + " (lote " +
                               lote.numero_lote + ")";

                    if (item.quantidade >
                        Number(lote.quantidade_atual)) {
                        DescarteModel.erro(
                            n + "a quantidade de " + nome +
                            " passa do estoque do lote (" +
                            lote.quantidade_atual + ").");
                    }

                    // o estoque do produto não pode
                    // ficar negativo (regra do banco)
                    if (item.quantidade > Number(lote.qnt)) {
                        DescarteModel.erro(
                            n + "o estoque do produto " +
                            lote.nome + " (" + lote.qnt +
                            ") é menor que a quantidade. " +
                            "Confira o estoque do produto.");
                    }

                    await executar(
                        `INSERT INTO tb_item_descarte
                           (id_descarte, id_produto, id_lote,
                            itens_qntd, motivo, observacao)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [idDescarte, lote.id_produto,
                         item.id_lote, item.quantidade,
                         item.motivo,
                         item.observacao == ""
                             ? null : item.observacao]
                    );

                    // RF_F6 - Atualizar Estoque
                    await executar(
                        `UPDATE tb_lote
                            SET quantidade_atual =
                                quantidade_atual - ?
                          WHERE id_lote = ?`,
                        [item.quantidade, item.id_lote]
                    );

                    await executar(
                        `UPDATE tb_produto
                            SET qnt = qnt - ?
                          WHERE id_produto = ?`,
                        [item.quantidade, lote.id_produto]
                    );
                }

                descarte.id_descarte = idDescarte;
                return idDescarte;
            }
        );
    }

    // Erro de regra: a mensagem vai para a tela
    static erro(mensagem) {
        let e = new Error(mensagem);
        e.mensagemUsuario = mensagem;
        throw e;
    }

    // Histórico de descartes com o prejuízo (regra 10)
    async listarDescartes() {

        let sql = `
            SELECT d.id_descarte, d.id_funcionario,
                   d.motivo,
                   DATE_FORMAT(d.data_descarte,
                               '%d/%m/%Y %H:%i')
                     AS data_br,
                   pf.nome AS funcionario,
                   COUNT(idc.id_lote) AS qtd_itens,
                   COALESCE(SUM(idc.itens_qntd), 0)
                     AS qtd_total,
                   COALESCE(SUM(idc.itens_qntd
                                * ic.itens_valor), 0)
                     AS prejuizo,
                   SUM(CASE WHEN idc.id_lote IS NOT NULL
                             AND ic.id_lote IS NULL
                            THEN 1 ELSE 0 END)
                     AS itens_sem_custo
              FROM tb_descarte d
             INNER JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = d.id_funcionario
              LEFT JOIN tb_item_descarte idc
                ON idc.id_descarte = d.id_descarte
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = idc.id_lote
             GROUP BY d.id_descarte, d.id_funcionario,
                      d.motivo, d.data_descarte, pf.nome
             ORDER BY d.data_descarte DESC,
                      d.id_descarte DESC
        `;

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let d = new DescarteModel(
                row["id_descarte"],
                row["id_funcionario"],
                row["motivo"] || ""
            );
            d.data_descarte = row["data_br"];
            d.nome_funcionario = row["funcionario"];
            d.qtd_itens = Number(row["qtd_itens"]);
            d.qtd_total = Number(row["qtd_total"]);
            d.prejuizo = Number(row["prejuizo"]);
            d.itens_sem_custo = Number(row["itens_sem_custo"]);

            lista.push(d);
        }

        return lista;
    }

    // Itens de um descarte
    async listarItens(id_descarte) {

        let sql = `
            SELECT idc.id_lote, idc.id_produto,
                   p.nome, l.numero_lote,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   idc.itens_qntd, idc.motivo,
                   idc.observacao,
                   ic.itens_valor AS custo
              FROM tb_item_descarte idc
             INNER JOIN tb_produto p
                ON p.id_produto = idc.id_produto
             INNER JOIN tb_lote l
                ON l.id_lote = idc.id_lote
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = idc.id_lote
             WHERE idc.id_descarte = ?
             ORDER BY p.nome, l.numero_lote
        `;

        let rows = await conexao.ExecutaComando(
            sql, [id_descarte]
        );

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push(new ItemDescarteModel(
                row["id_lote"],
                row["id_produto"],
                row["nome"],
                row["numero_lote"],
                row["validade_br"],
                Number(row["itens_qntd"]),
                row["motivo"],
                row["observacao"] || "",
                row["custo"] == null
                    ? null : Number(row["custo"])
            ));
        }

        return lista;
    }

    // Lotes que podem ser descartados (regra 6):
    // qualquer lote com estoque, vencido ou não.
    // Vencidos primeiro (regra 1).
    async listarLotesComEstoque(hoje) {

        let sql = `
            SELECT l.id_lote, l.numero_lote,
                   l.quantidade_atual,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   DATEDIFF(l.data_validade, ?) AS dias,
                   p.id_produto, p.nome,
                   m.nome AS marca,
                   ic.itens_valor AS custo
              FROM tb_lote l
             INNER JOIN tb_produto p
                ON p.id_produto = l.id_produto
             INNER JOIN tb_marca m
                ON m.id_marca = p.id_marca
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = l.id_lote
             WHERE l.quantidade_atual > 0
             ORDER BY p.nome, l.data_validade
        `;

        let rows = await conexao.ExecutaComando(sql, [hoje]);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push({
                id_lote: row["id_lote"],
                numero_lote: row["numero_lote"],
                estoque: Number(row["quantidade_atual"]),
                validade_br: row["validade_br"] || "-",
                // sem validade: trata como não vencido
                dias: row["dias"] == null
                    ? 9999 : Number(row["dias"]),
                id_produto: row["id_produto"],
                nome: row["nome"],
                marca: row["marca"],
                custo: row["custo"] == null
                    ? null : Number(row["custo"])
            });
        }

        return lista;
    }
}

module.exports = DescarteModel;
