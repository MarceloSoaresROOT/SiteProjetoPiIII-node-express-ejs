const Database = require("../db/database");

const banco = new Database();

class Entrega
{
    #id_entrega;
    #id_pedido;
    #modalidade;
    #codigo_rastreio;
    #status;
    #data_prevista;
    #data_conclusao;
    #id_endereco;

    constructor(id_entrega, id_pedido, modalidade, codigo_rastreio, status, data_prevista, data_conclusao, id_endereco)
    {
        this.#id_entrega = id_entrega;
        this.#id_pedido = id_pedido;
        this.#modalidade = modalidade;
        this.#codigo_rastreio = codigo_rastreio;
        this.#status = status;
        this.#data_prevista = data_prevista;
        this.#data_conclusao = data_conclusao;
        this.#id_endereco = id_endereco;
    }

    // Gets
    get id_entrega() { return this.#id_entrega; }
    get id_pedido() { return this.#id_pedido; }
    get modalidade() { return this.#modalidade; }
    get codigo_rastreio() { return this.#codigo_rastreio; }
    get status() { return this.#status; }
    get data_prevista() { return this.#data_prevista; }
    get data_conclusao() { return this.#data_conclusao; }
    get id_endereco() { return this.#id_endereco; }

    // Sets
    set id_entrega(v) { this.#id_entrega = v; }
    set id_pedido(v) { this.#id_pedido = v; }
    set modalidade(v) { this.#modalidade = v; }
    set codigo_rastreio(v) { this.#codigo_rastreio = v; }
    set status(v) { this.#status = v; }
    set data_prevista(v) { this.#data_prevista = v; }
    set data_conclusao(v) { this.#data_conclusao = v; }
    set id_endereco(v) { this.#id_endereco = v; }

    // Grava a entrega do pedido; como id_pedido é único, voltar e salvar de novo atualiza
    async gravar()
    {
        let sql = `insert into tb_entrega (id_pedido, modalidade, status, id_endereco)
                   values (?, ?, ?, ?)
                   on duplicate key update
                   modalidade = values(modalidade),
                   id_endereco = values(id_endereco)`;

        let valores = [this.#id_pedido, this.#modalidade, this.#status, this.#id_endereco];

        let result = await banco.ExecutaComandoNonQuery(sql, valores);

        return result;
    }

    async obterPorPedido(id_pedido)
    {
        let sql = `select id_entrega, id_pedido, modalidade, codigo_rastreio, status,
                          data_prevista, data_conclusao, id_endereco
                   from tb_entrega
                   where id_pedido = ?`;

        let rows = await banco.ExecutaComando(sql, [id_pedido]);

        if (rows.length > 0)
        {
            let r = rows[0];

            return new Entrega(
                r["id_entrega"], r["id_pedido"], r["modalidade"], r["codigo_rastreio"],
                r["status"], r["data_prevista"], r["data_conclusao"], r["id_endereco"]
            );
        }

        return null;
    }
}

module.exports = Entrega;
