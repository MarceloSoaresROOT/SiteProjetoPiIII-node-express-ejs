const Database = require("../db/database");

const banco = new Database();

class ContaReceber
{
    #id_recebimento;
    #id_pedido;
    #data_recebimento;
    #valor;
    #forma_pagamento;
    #status;

    constructor(id_recebimento, id_pedido, data_recebimento, valor, forma_pagamento, status = "PENDENTE")
    {
        this.#id_recebimento = id_recebimento;
        this.#id_pedido = id_pedido;
        this.#data_recebimento = data_recebimento;
        this.#valor = valor;
        this.#forma_pagamento = forma_pagamento;
        this.#status = status;
    }

    // Gets
    get id_recebimento() { return this.#id_recebimento; }
    get id_pedido() { return this.#id_pedido; }
    get data_recebimento() { return this.#data_recebimento; }
    get valor() { return this.#valor; }
    get forma_pagamento() { return this.#forma_pagamento; }
    get status() { return this.#status; }

    // Sets
    set id_recebimento(v) { this.#id_recebimento = v; }
    set id_pedido(v) { this.#id_pedido = v; }
    set data_recebimento(v) { this.#data_recebimento = v; }
    set valor(v) { this.#valor = v; }
    set forma_pagamento(v) { this.#forma_pagamento = v; }
    set status(v) { this.#status = v; }

    async cadastrar()
    {
        let sql = `insert into tb_contas_receber (id_pedido, valor, forma_pagamento, status)
                   values (?, ?, ?, ?)`;

        let valores = [this.#id_pedido, this.#valor, this.#forma_pagamento, this.#status];

        let result = await banco.ExecutaComandoLastInserted(sql, valores);

        if (result)
        {
            this.#id_recebimento = result;
            return true;
        }

        return false;
    }

    // a pessoa voltou e trocou a forma de pagamento enquanto ainda está pendente
    async atualizarForma()
    {
        let sql = `update tb_contas_receber
                   set forma_pagamento = ?, valor = ?
                   where id_recebimento = ? and status = 'PENDENTE'`;

        let valores = [this.#forma_pagamento, this.#valor, this.#id_recebimento];

        let result = await banco.ExecutaComandoNonQuery(sql, valores);

        return result;
    }

    // uso da gestão: marca o dinheiro como recebido hoje
    async confirmar()
    {
        let sql = `update tb_contas_receber
                   set status = 'RECEBIDO', data_recebimento = CURDATE()
                   where id_recebimento = ? and status = 'PENDENTE'`;

        let result = await banco.ExecutaComandoNonQuery(sql, [this.#id_recebimento]);

        return result;
    }

    // usado quando o pedido é cancelado ou expira
    async cancelarPorPedido(id_pedido)
    {
        let sql = `update tb_contas_receber
                   set status = 'CANCELADO'
                   where id_pedido = ? and status = 'PENDENTE'`;

        let result = await banco.ExecutaComandoNonQuery(sql, [id_pedido]);

        return result;
    }

    // lista para a gestão: pendentes primeiro, depois as mais recentes
    async listar()
    {
        let sql = `select c.id_recebimento, c.id_pedido, c.data_recebimento, c.valor,
                          c.forma_pagamento, c.status, p.data_pedido
                   from tb_contas_receber c
                   inner join tb_pedido p
                       on p.id_pedido = c.id_pedido
                   order by (c.status = 'PENDENTE') desc, c.id_recebimento desc`;

        let rows = await banco.ExecutaComando(sql);

        return rows;
    }

    async obterPorPedido(id_pedido)
    {
        let sql = `select id_recebimento, id_pedido, data_recebimento, valor, forma_pagamento, status
                   from tb_contas_receber
                   where id_pedido = ?
                   order by id_recebimento desc
                   limit 1`;

        let rows = await banco.ExecutaComando(sql, [id_pedido]);

        if (rows.length > 0)
        {
            let r = rows[0];

            return new ContaReceber(
                r["id_recebimento"], r["id_pedido"], r["data_recebimento"],
                r["valor"], r["forma_pagamento"], r["status"]
            );
        }

        return null;
    }
}

module.exports = ContaReceber;
