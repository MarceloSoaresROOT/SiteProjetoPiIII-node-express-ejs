const Database = require("../db/database");

const banco = new Database();

// Relatório: DEVOLUÇÕES NO PERÍODO
class RelatorioDevolucoesModel {

    #devolucaoId;
    #data;
    #pedidoId;
    #cliente;
    #produto;
    #categoria;
    #lote;
    #quantidade;
    #valorUnitario;
    #valor;
    #funcionario;

    get devolucaoId() { return this.#devolucaoId; }
    set devolucaoId(value) { this.#devolucaoId = value; }

    get data() { return this.#data; }
    set data(value) { this.#data = value; }

    get pedidoId() { return this.#pedidoId; }
    set pedidoId(value) { this.#pedidoId = value; }

    get cliente() { return this.#cliente; }
    set cliente(value) { this.#cliente = value; }

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get categoria() { return this.#categoria; }
    set categoria(value) { this.#categoria = value; }

    get lote() { return this.#lote; }
    set lote(value) { this.#lote = value; }

    get quantidade() { return this.#quantidade; }
    set quantidade(value) { this.#quantidade = value; }

    get valorUnitario() { return this.#valorUnitario; }
    set valorUnitario(value) { this.#valorUnitario = value; }

    get valor() { return this.#valor; }
    set valor(value) { this.#valor = value; }

    get funcionario() { return this.#funcionario; }
    set funcionario(value) { this.#funcionario = value; }

    // filtros: inicio, fim, id_categoria, id_produto, id_funcionario
    async listar(filtros) {

        let valores = [filtros.inicio, filtros.fim];
        let sqlWhere = ` where d.data_devolucao >= ?
                           and d.data_devolucao <
                               date_add(?, interval 1 day) `;

        if (filtros.id_categoria > 0) {
            sqlWhere += " and pr.id_categoria = ? ";
            valores.push(filtros.id_categoria);
        }
        if (filtros.id_produto > 0) {
            sqlWhere += " and pr.id_produto = ? ";
            valores.push(filtros.id_produto);
        }
        if (filtros.id_funcionario > 0) {
            sqlWhere += " and d.id_funcionario = ? ";
            valores.push(filtros.id_funcionario);
        }

        let sql = `select d.id_devolucao, d.id_pedido,
                          date_format(d.data_devolucao,
                                      '%d/%m/%Y %H:%i') as data_br,
                          pr.nome,
                          coalesce(c.nome, c.descricao) as categoria,
                          l.numero_lote,
                          idv.itens_qntd,
                          ip.item_valorUnitario as valor_unitario,
                          coalesce(cpf.nome, cpj.nome_fantasia,
                                   cpj.razao_social, '-') as cliente,
                          coalesce(f.nome, '-') as funcionario
                     from tb_item_devolucao idv
                    inner join tb_devolucao d
                       on d.id_devolucao = idv.id_devolucao
                    inner join tb_produto pr
                       on pr.id_produto = idv.id_produto
                    inner join tb_categoria c
                       on c.id_categoria = pr.id_categoria
                    inner join tb_lote l
                       on l.id_lote = idv.id_lote
                     left join tb_item_pedido ip
                       on ip.id_pedido = d.id_pedido
                      and ip.id_produto = idv.id_produto
                      and ip.id_lote = idv.id_lote
                     left join tb_pedido pe
                       on pe.id_pedido = d.id_pedido
                     left join tb_pessoa_fisica cpf
                       on cpf.id_pessoa = pe.id_pessoa
                     left join tb_pessoa_juridica cpj
                       on cpj.id_pessoa = pe.id_pessoa
                     left join tb_pessoa_fisica f
                       on f.id_pessoa = d.id_funcionario
                   ${sqlWhere}
                    order by d.data_devolucao desc,
                             d.id_devolucao desc, pr.nome`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioDevolucoesModel();
            item.devolucaoId = rows[i]["id_devolucao"];
            item.data = rows[i]["data_br"];
            item.pedidoId = rows[i]["id_pedido"];
            item.cliente = rows[i]["cliente"];
            item.produto = rows[i]["nome"];
            item.categoria = rows[i]["categoria"];
            item.lote = rows[i]["numero_lote"];
            item.quantidade = Number(rows[i]["itens_qntd"]);
            item.valorUnitario = Number(rows[i]["valor_unitario"] || 0);
            item.valor = Math.round(item.quantidade *
                item.valorUnitario * 100) / 100;
            item.funcionario = rows[i]["funcionario"];
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioDevolucoesModel;
