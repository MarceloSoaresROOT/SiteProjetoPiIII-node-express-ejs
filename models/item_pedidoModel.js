const Database = require("../db/database");

const banco = new Database();

class item_pedido {
    #itens_qntd;
    #itens_valor;
    #itens_valorUnidade;
    #id_produto;
    #id_pedido;
    #id_lote;
    #nome;

    constructor(itens_qntd, itens_valor, itens_valorUnidade, id_produto, id_pedido, id_lote, nome) {
        this.#itens_qntd = itens_qntd;
        this.#itens_valor = itens_valor;
        this.#itens_valorUnidade = itens_valorUnidade;
        this.#id_produto = id_produto;
        this.#id_pedido = id_pedido;
        this.#id_lote = id_lote;
        this.#nome = nome;
    }

    // Gets
    get itens_qntd() {
        return this.#itens_qntd;
    }

    get itens_valor() {
        return this.#itens_valor;
    }

    get itens_valorUnidade() {
        return this.#itens_valorUnidade;
    }

    get id_produto() {
        return this.#id_produto;
    }

    get id_pedido() {
        return this.#id_pedido;
    }

    get id_lote() {
        return this.#id_lote;
    }

    get nome() {
        return this.#nome;
    }

    // Sets
    set itens_qntd(itens_qntd) {
        this.#itens_qntd = itens_qntd;
    }

    set itens_valor(itens_valor) {
        this.#itens_valor = itens_valor;
    }

    set itens_valorUnidade(itens_valorUnidade) {
        this.#itens_valorUnidade = itens_valorUnidade;
    }

    set id_produto(id_produto) {
        this.#id_produto = id_produto;
    }

    set id_pedido(id_pedido) {
        this.#id_pedido = id_pedido;
    }
    set id_lote(id_lote) {
        this.#id_lote = id_lote;
    }

    set nome(nome) {
        this.#nome = nome;
    }

    async gravar() {
        // O mesmo produto pode sair do mesmo lote duas vezes no pedido
        let sql = `insert into tb_item_pedido
                       (id_pedido, id_produto, id_lote, itens_qntd,
                        itens_valor, item_valorUnitario)
                   values (?, ?, ?, ?, ?, ?)
                   on duplicate key update
                       itens_qntd = itens_qntd + values(itens_qntd),
                       itens_valor = itens_valor + values(itens_valor)`;

        let valores = [this.#id_pedido, this.#id_produto, this.#id_lote, this.#itens_qntd, this.#itens_valor, this.#itens_valorUnidade];

        let result = await banco.ExecutaComandoNonQuery(sql, valores);

        return result;
    }

    async listarPorPedido(id_pedido) {
        let sql = `SELECT i.id_pedido, i.id_produto, i.id_lote,
                          i.itens_qntd, i.itens_valor, i.item_valorUnitario,
                          p.nome
                   FROM tb_item_pedido i
                   INNER JOIN tb_produto p
                       ON p.id_produto = i.id_produto
                   WHERE i.id_pedido = ?
                   ORDER BY p.nome`;

        let rows = await banco.ExecutaComando(sql, [id_pedido]);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(new item_pedido(
                rows[i]["itens_qntd"],
                rows[i]["itens_valor"],
                rows[i]["item_valorUnitario"],
                rows[i]["id_produto"],
                rows[i]["id_pedido"],
                rows[i]["id_lote"],
                rows[i]["nome"]
            ));
        }

        return lista;
    }

}

module.exports = item_pedido;
