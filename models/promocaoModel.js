const Database = require("../db/database");
const ItemPromocaoModel = require("./itemPromocaoModel");

const conexao = new Database();

// Caso de uso Definir Promoção (RF_F5)
// Coloca em promoção LOTES (principalmente os que
// estão perto de vencer), com % de desconto e
// período de validade da promoção.
//
// Regras (aprovadas pelo grupo):
//  1) qtd do lote na promoção: 1 até o estoque do lote
//  2) início >= hoje; fim >= início
//  3) a promoção não pode terminar depois da
//     validade de nenhum lote dela
//  4) lote vencido ou sem estoque não entra
//  5) o mesmo lote não pode estar em duas promoções
//     ativas com períodos que se cruzam
//  + preço promocional > 0 e < preço normal
//
// As datas de "hoje" vêm do servidor Node (fuso do
// Brasil), e não do CURDATE() do banco na nuvem,
// que pode estar em outro fuso.
class PromocaoModel {

    #id_promocao;
    #descricao;
    #percentual_desconto;
    #data_inicio;
    #data_fim;
    #ativa;
    #itens;
    #status;
    #qtd_lotes;

    constructor(id_promocao = 0, descricao = "",
                percentual_desconto = 0,
                data_inicio = "", data_fim = "",
                itens = []) {
        this.#id_promocao = id_promocao;
        this.#descricao = descricao;
        this.#percentual_desconto = percentual_desconto;
        this.#data_inicio = data_inicio;
        this.#data_fim = data_fim;
        this.#ativa = "S";
        this.#itens = itens;
        this.#status = "";
        this.#qtd_lotes = 0;
    }

    get id_promocao() { return this.#id_promocao; }
    set id_promocao(v) { this.#id_promocao = v; }

    get descricao() { return this.#descricao; }
    set descricao(v) { this.#descricao = v; }

    get percentual_desconto() {
        return this.#percentual_desconto;
    }
    set percentual_desconto(v) {
        this.#percentual_desconto = v;
    }

    get data_inicio() { return this.#data_inicio; }
    set data_inicio(v) { this.#data_inicio = v; }

    get data_fim() { return this.#data_fim; }
    set data_fim(v) { this.#data_fim = v; }

    get ativa() { return this.#ativa; }
    set ativa(v) { this.#ativa = v; }

    get itens() { return this.#itens; }
    set itens(v) { this.#itens = v; }

    // Vigente / Agendada / Encerrada
    get status() { return this.#status; }
    set status(v) { this.#status = v; }

    get qtd_lotes() { return this.#qtd_lotes; }
    set qtd_lotes(v) { this.#qtd_lotes = v; }

    // -------------------------------------------------
    // Grava a promoção e seus lotes em UMA transação.
    // Confere de novo, direto no banco, as regras de
    // cada lote. Se qualquer lote falhar, NADA é
    // gravado. Retorna o id da promoção.
    // -------------------------------------------------
    async gravar(hoje) {

        let promo = this;

        return await conexao.ExecutaTransacao(
            async function (executar) {

                let r = await executar(
                    `INSERT INTO tb_promocao
                       (descricao, percentual_desconto,
                        data_inicio, data_fim, ativa)
                     VALUES (?, ?, ?, ?, 'S')`,
                    [promo.descricao,
                     promo.percentual_desconto,
                     promo.data_inicio,
                     promo.data_fim]
                );

                let idPromocao = r.insertId;

                for (let i = 0; i < promo.itens.length; i++) {

                    let item = promo.itens[i];
                    let n = "Item " + (i + 1) + ": ";

                    // dados atuais do lote e do produto
                    let rows = await executar(
                        `SELECT l.id_lote, l.id_produto,
                                l.numero_lote,
                                l.quantidade_atual,
                                DATE_FORMAT(l.data_validade,
                                            '%Y-%m-%d')
                                  AS validade,
                                DATE_FORMAT(l.data_validade,
                                            '%d/%m/%Y')
                                  AS validade_br,
                                p.nome, p.preco
                           FROM tb_lote l
                          INNER JOIN tb_produto p
                             ON p.id_produto = l.id_produto
                          WHERE l.id_lote = ?`,
                        [item.id_lote]
                    );

                    if (rows.length == 0) {
                        PromocaoModel.erro(
                            n + "lote não encontrado.");
                    }

                    let lote = rows[0];
                    let nome = lote.nome + " (lote " +
                               lote.numero_lote + ")";
                    let preco = Number(lote.preco);

                    // regra 4
                    if (lote.validade == null
                        || lote.validade < hoje) {
                        PromocaoModel.erro(
                            n + nome + " está vencido.");
                    }
                    if (Number(lote.quantidade_atual) <= 0) {
                        PromocaoModel.erro(
                            n + nome + " está sem estoque.");
                    }

                    // regra 1
                    if (item.quantidade >
                        Number(lote.quantidade_atual)) {
                        PromocaoModel.erro(
                            n + "a quantidade de " + nome +
                            " passa do estoque (" +
                            lote.quantidade_atual + ").");
                    }

                    // regra 3
                    if (promo.data_fim > lote.validade) {
                        PromocaoModel.erro(
                            n + nome + " vence em " +
                            lote.validade_br + ", antes do " +
                            "fim da promoção.");
                    }

                    // preço promocional
                    if (!(item.preco_promocional < preco)) {
                        PromocaoModel.erro(
                            n + "o preço promocional de " +
                            nome + " precisa ser menor que " +
                            "o preço normal (R$ " +
                            preco.toFixed(2).replace(".", ",") +
                            ").");
                    }

                    // regra 5
                    let conflito = await executar(
                        `SELECT pr.id_promocao, pr.descricao
                           FROM tb_item_promocao ip
                          INNER JOIN tb_promocao pr
                             ON pr.id_promocao = ip.id_promocao
                          WHERE ip.id_lote = ?
                            AND pr.ativa = 'S'
                            AND pr.id_promocao <> ?
                            AND pr.data_inicio <= ?
                            AND pr.data_fim >= ?`,
                        [item.id_lote, idPromocao,
                         promo.data_fim, promo.data_inicio]
                    );

                    if (conflito.length > 0) {
                        PromocaoModel.erro(
                            n + nome + " já está na " +
                            "promoção nº " +
                            conflito[0].id_promocao + " (" +
                            conflito[0].descricao +
                            ") no mesmo período.");
                    }

                    item.id_produto = lote.id_produto;

                    await executar(
                        `INSERT INTO tb_item_promocao
                           (id_promocao, id_lote, id_produto,
                            itens_qntd, itens_valor)
                         VALUES (?, ?, ?, ?, ?)`,
                        [idPromocao, item.id_lote,
                         lote.id_produto, item.quantidade,
                         item.preco_promocional]
                    );
                }

                promo.id_promocao = idPromocao;
                return idPromocao;
            }
        );
    }

    // Erro de regra: a mensagem vai para a tela
    static erro(mensagem) {
        let e = new Error(mensagem);
        e.mensagemUsuario = mensagem;
        throw e;
    }

    // Encerra antes do fim (ativa = 'N')
    async encerrar(id) {
        let sql = `UPDATE tb_promocao
                      SET ativa = 'N'
                    WHERE id_promocao = ?
                      AND ativa = 'S'`;

        return await conexao.ExecutaComandoNonQuery(
            sql, [id]
        );
    }

    // Lista das promoções com o status calculado
    async listarPromocoes(hoje) {

        let sql = `
            SELECT pr.id_promocao, pr.descricao,
                   pr.percentual_desconto, pr.ativa,
                   DATE_FORMAT(pr.data_inicio, '%d/%m/%Y')
                     AS inicio_br,
                   DATE_FORMAT(pr.data_fim, '%d/%m/%Y')
                     AS fim_br,
                   CASE
                     WHEN pr.ativa = 'N'
                          OR pr.data_fim < ?
                       THEN 'Encerrada'
                     WHEN pr.data_inicio > ?
                       THEN 'Agendada'
                     ELSE 'Vigente'
                   END AS status,
                   (SELECT COUNT(*)
                      FROM tb_item_promocao ip
                     WHERE ip.id_promocao = pr.id_promocao)
                     AS qtd_lotes
              FROM tb_promocao pr
             ORDER BY pr.data_inicio DESC,
                      pr.id_promocao DESC
        `;

        let rows = await conexao.ExecutaComando(
            sql, [hoje, hoje]
        );

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let promo = new PromocaoModel(
                row["id_promocao"],
                row["descricao"],
                Number(row["percentual_desconto"]),
                row["inicio_br"],
                row["fim_br"]
            );
            promo.ativa = row["ativa"];
            promo.status = row["status"];
            promo.qtd_lotes = Number(row["qtd_lotes"]);

            lista.push(promo);
        }

        return lista;
    }

    // Lotes de uma promoção
    async listarItens(id_promocao) {

        let sql = `
            SELECT ip.id_lote, ip.id_produto,
                   p.nome, l.numero_lote,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   ip.itens_qntd, p.preco, ip.itens_valor
              FROM tb_item_promocao ip
             INNER JOIN tb_lote l
                ON l.id_lote = ip.id_lote
             INNER JOIN tb_produto p
                ON p.id_produto = l.id_produto
             WHERE ip.id_promocao = ?
             ORDER BY p.nome, l.numero_lote
        `;

        let rows = await conexao.ExecutaComando(
            sql, [id_promocao]
        );

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push(new ItemPromocaoModel(
                row["id_lote"],
                row["id_produto"],
                row["nome"],
                row["numero_lote"],
                row["validade_br"],
                Number(row["itens_qntd"]),
                Number(row["preco"]),
                Number(row["itens_valor"])
            ));
        }

        return lista;
    }

    // Lotes que PODEM entrar em promoção (regra 4):
    // validade de hoje em diante e estoque > 0.
    // A tela filtra por "vence em até X dias".
    async listarLotesDisponiveis(hoje) {

        let sql = `
            SELECT l.id_lote, l.numero_lote,
                   l.quantidade_atual,
                   DATE_FORMAT(l.data_validade, '%Y-%m-%d')
                     AS validade,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   DATEDIFF(l.data_validade, ?) AS dias,
                   p.id_produto, p.nome, p.preco,
                   m.nome AS marca,
                   (SELECT COUNT(*)
                      FROM tb_item_promocao ip
                     INNER JOIN tb_promocao pr
                        ON pr.id_promocao = ip.id_promocao
                     WHERE ip.id_lote = l.id_lote
                       AND pr.ativa = 'S'
                       AND pr.data_fim >= ?)
                     AS em_promocao
              FROM tb_lote l
             INNER JOIN tb_produto p
                ON p.id_produto = l.id_produto
             INNER JOIN tb_marca m
                ON m.id_marca = p.id_marca
             WHERE l.data_validade >= ?
               AND l.quantidade_atual > 0
             ORDER BY l.data_validade, p.nome
        `;

        let rows = await conexao.ExecutaComando(
            sql, [hoje, hoje, hoje]
        );

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            lista.push({
                id_lote: row["id_lote"],
                numero_lote: row["numero_lote"],
                quantidade_atual:
                    Number(row["quantidade_atual"]),
                validade: row["validade"],
                validade_br: row["validade_br"],
                dias: Number(row["dias"]),
                id_produto: row["id_produto"],
                nome: row["nome"],
                marca: row["marca"],
                preco: Number(row["preco"]),
                em_promocao: Number(row["em_promocao"]) > 0
            });
        }

        return lista;
    }
}

module.exports = PromocaoModel;
