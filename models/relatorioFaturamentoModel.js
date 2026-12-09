const Database = require("../db/database");

const banco = new Database();

// Relatório: FATURAMENTO POR PERÍODO
// Cada objeto é um pedido do período.
// Faturamento = soma do valor_total dos pedidos.
class RelatorioFaturamentoModel {

    #pedidoId;
    #data;
    #cliente;
    #itens;
    #valor;

    get pedidoId() { return this.#pedidoId; }
    set pedidoId(value) { this.#pedidoId = value; }

    get data() { return this.#data; }
    set data(value) { this.#data = value; }

    get cliente() { return this.#cliente; }
    set cliente(value) { this.#cliente = value; }

    get itens() { return this.#itens; }
    set itens(value) { this.#itens = value; }

    get valor() { return this.#valor; }
    set valor(value) { this.#valor = value; }

    // filtros: inicio, fim
    async listar(filtros) {

        let sql = `select pe.id_pedido,
                          date_format(pe.data_pedido,
                                      '%d/%m/%Y %H:%i') as data_br,
                          coalesce(pf.nome, p.email) as cliente,
                          (select sum(ip.itens_qntd)
                             from tb_item_pedido ip
                            where ip.id_pedido = pe.id_pedido)
                            as itens,
                          pe.valor_total
                     from tb_pedido pe
                    inner join tb_pessoa p
                       on p.id_pessoa = pe.id_pessoa
                     left join tb_pessoa_fisica pf
                       on pf.id_pessoa = pe.id_pessoa
                    where pe.data_pedido >= ?
                      and pe.data_pedido <
                          date_add(?, interval 1 day)
                    order by pe.data_pedido desc, pe.id_pedido desc`;

        let valores = [filtros.inicio, filtros.fim];

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioFaturamentoModel();
            item.pedidoId = rows[i]["id_pedido"];
            item.data = rows[i]["data_br"];
            item.cliente = rows[i]["cliente"];
            item.itens = Number(rows[i]["itens"] || 0);
            item.valor = Number(rows[i]["valor_total"]);
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioFaturamentoModel;
