const Database = require("../db/database");

const banco = new Database();

class loteModel {

    #id_lote;
    #id_produto;
    #numero_lote;
    #data_validade;
    #quantidade_atual;
    #nome;

    get id_lote() { return this.#id_lote; }
    set id_lote(valor) { this.#id_lote = valor; }

    get id_produto() { return this.#id_produto; }
    set id_produto(valor) { this.#id_produto = valor; }

    get numero_lote() { return this.#numero_lote; }
    set numero_lote(valor) { this.#numero_lote = valor; }

    get data_validade() { return this.#data_validade; }
    set data_validade(valor) { this.#data_validade = valor; }

    get quantidade_atual() { return this.#quantidade_atual; }
    set quantidade_atual(valor) { this.#quantidade_atual = valor; }

    get nome() { return this.#nome; }
    set nome(valor) { this.#nome = valor; }

    constructor(id_lote, id_produto, numero_lote, data_validade, quantidade_atual, nome) {
        this.#id_lote = id_lote;
        this.#id_produto = id_produto;
        this.#numero_lote = numero_lote;
        this.#data_validade = data_validade;
        this.#quantidade_atual = quantidade_atual;
        this.#nome = nome;
    }

    // estoque dos lotes do produto que ainda estão na validade
    async somarLotes(id_produto) {
        let sql = `SELECT SUM(quantidade_atual) AS total
                     FROM tb_lote
                    WHERE id_produto = ?
                      AND data_validade >= CURDATE()
                      AND quantidade_atual > 0`;

        let rows = await banco.ExecutaComando(sql, [id_produto]);

        return Number(rows[0].total || 0);
    }

    // lotes do produto, os que vencem primeiro saem primeiro
    async buscarLotes(id_produto) {
        let sql = `SELECT id_lote, id_produto, data_validade, quantidade_atual
                     FROM tb_lote
                    WHERE id_produto = ?
                      AND data_validade >= CURDATE()
                      AND quantidade_atual > 0
                    ORDER BY data_validade ASC`;

        let rows = await banco.ExecutaComando(sql, [id_produto]);

        return rows;
    }

    async atualizarLote(id_lote, quantidade) {
        let sql = `UPDATE tb_lote
                      SET quantidade_atual = quantidade_atual - ?
                    WHERE id_lote = ?
                      AND quantidade_atual >= ?`;

        let valores = [quantidade, id_lote, quantidade];

        return await banco.ExecutaComando(sql, valores);
    }

    async devolverLote(id_lote, quantidade) {
        let sql = `UPDATE tb_lote
                      SET quantidade_atual = quantidade_atual + ?
                    WHERE id_lote = ?`;

        return await banco.ExecutaComando(sql, [quantidade, id_lote]);
    }
}

module.exports = loteModel;
