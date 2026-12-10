const Database = require("../db/database");

const banco = new Database()

class Pedido {
    #id_pedido;
    #id_pessoa;
    #data_pedido;
    #valor_total;
    #status;

    constructor(id_pedido, id_pessoa, data_pedido, valor_total = 0, status = "Pendente") {
        this.#id_pessoa = id_pessoa
        this.#id_pedido = id_pedido;
        this.#data_pedido = data_pedido;
        this.#valor_total = valor_total;
        this.#status = status;
    }

    // Gets
    get id_pedido() {
        return this.#id_pedido;
    }
    get id_pessoa() {
        return this.#id_pessoa
    }

    get data_pedido() {
        return this.#data_pedido;
    }

    get valor_total() {
        return this.#valor_total;
    }

    get status() {
        return this.#status;
    }

    // Sets
    set id_pedido(id_pedido) {
        this.#id_pedido = id_pedido;
    }

    set id_pessoa(id_pessoa) {
        this.#id_pessoa = id_pessoa
    }

    set data_pedido(data_pedido) {
        this.#data_pedido = data_pedido;
    }

    set valor_total(valor_total) {
        this.#valor_total = valor_total;
    }

    set status(status) {
        this.#status = status;
    }

    async obter(id) {
        let sql = `SELECT id_pedido, id_pessoa, data_pedido, valor_total, status
                   FROM tb_pedido
                   WHERE id_pedido = ?`;

        let rows = await banco.ExecutaComando(sql, [id]);

        if (rows.length > 0) {
            return new Pedido(
                rows[0]["id_pedido"],
                rows[0]["id_pessoa"],
                rows[0]["data_pedido"],
                rows[0]["valor_total"],
                rows[0]["status"]
            );
        }

        return null;
    }

    async atualizarValorTotal() {
        let sql = "update tb_pedido set valor_total = ? where id_pedido = ?";
        let valores = [this.#valor_total, this.#id_pedido];
        let result = await banco.ExecutaComandoNonQuery(sql, valores);

        return result;

    }

    async atualizarStatus() {
        let sql = "update tb_pedido set status = ? where id_pedido = ?";
        let valores = [this.#status, this.#id_pedido];
        let result = await banco.ExecutaComandoNonQuery(sql, valores);

        return result;
    }

    async cadastrar() {
        let sql = "insert into tb_pedido (id_pessoa,data_pedido,valor_total,status) values(?,?,?,?)"
        let valores = [this.#id_pessoa, this.#data_pedido, this.#valor_total, this.#status]
        let result = await banco.ExecutaComandoLastInserted(sql, valores);

        if (result) {
            this.#id_pedido = result;
            return true;
        }

        return false;
    }
    async listarPorPessoa(id_pessoa) {
        let sql = `SELECT id_pedido, id_pessoa, data_pedido, valor_total, status
                FROM tb_pedido
                WHERE id_pessoa = ?
                ORDER BY data_pedido DESC, id_pedido DESC`;

        let rows = await banco.ExecutaComando(sql, [id_pessoa]);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(new Pedido(
                rows[i]["id_pedido"],
                rows[i]["id_pessoa"],
                rows[i]["data_pedido"],
                rows[i]["valor_total"],
                rows[i]["status"]
            ));
        }

        return lista;
    }
    // Pedidos do cliente que o funcionário aprovou e que o cliente ainda não viu o aviso
    async listarAprovadosSemAviso(id_pessoa) {
        let sql = `SELECT id_pedido, id_pessoa, data_pedido, valor_total, status
                   FROM tb_pedido
                   WHERE id_pessoa = ?
                     AND status = 'Pago'
                     AND notificado = 'N'
                   ORDER BY id_pedido`;

        let rows = await banco.ExecutaComando(sql, [id_pessoa]);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(new Pedido(
                rows[i]["id_pedido"],
                rows[i]["id_pessoa"],
                rows[i]["data_pedido"],
                rows[i]["valor_total"],
                rows[i]["status"]
            ));
        }

        return lista;
    }

    // O cliente já viu o aviso de aprovação deste pedido
    async marcarAvisado(id_pedido) {
        let sql = "update tb_pedido set notificado = 'S' where id_pedido = ?";
        return await banco.ExecutaComandoNonQuery(sql, [id_pedido]);
    }

    async listarPendentesVencidos(dias) {
        let sql = `SELECT id_pedido, id_pessoa, data_pedido, valor_total, status
               FROM tb_pedido
               WHERE status = 'Pendente'
               AND data_pedido < DATE_SUB(NOW(), INTERVAL ? DAY)`;

        let rows = await banco.ExecutaComando(sql, [dias]);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(new Pedido(
                rows[i]["id_pedido"],
                rows[i]["id_pessoa"],
                rows[i]["data_pedido"],
                rows[i]["valor_total"],
                rows[i]["status"]
            ));
        }

        return lista;
    }

}

module.exports = Pedido;
