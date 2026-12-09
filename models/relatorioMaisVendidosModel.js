const Database = require("../db/database");

const banco = new Database();

// Relatório: PRODUTOS MAIS VENDIDOS
// Cada objeto é uma linha do ranking.
// Venda = todo item de pedido (a tb_pedido não tem status).
class RelatorioMaisVendidosModel {

    #produto;
    #categoria;
    #marca;
    #fornecedor;
    #quantidade;
    #valor;
    #pedidos;

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get categoria() { return this.#categoria; }
    set categoria(value) { this.#categoria = value; }

    get marca() { return this.#marca; }
    set marca(value) { this.#marca = value; }

    get fornecedor() { return this.#fornecedor; }
    set fornecedor(value) { this.#fornecedor = value; }

    get quantidade() { return this.#quantidade; }
    set quantidade(value) { this.#quantidade = value; }

    get valor() { return this.#valor; }
    set valor(value) { this.#valor = value; }

    get pedidos() { return this.#pedidos; }
    set pedidos(value) { this.#pedidos = value; }

    // filtros: inicio, fim, id_categoria, id_marca,
    //          id_fornecedor, limite (0 = todos)
    async listar(filtros) {

        let valores = [filtros.inicio, filtros.fim];

        // o where é montado aos poucos: cada filtro
        // preenchido acrescenta uma condição e um valor
        let sqlWhere = ` where pe.data_pedido >= ?
                           and pe.data_pedido <
                               date_add(?, interval 1 day) `;

        if (filtros.id_categoria > 0) {
            sqlWhere += " and pr.id_categoria = ? ";
            valores.push(filtros.id_categoria);
        }
        if (filtros.id_marca > 0) {
            sqlWhere += " and pr.id_marca = ? ";
            valores.push(filtros.id_marca);
        }
        if (filtros.id_fornecedor > 0) {
            // fornecedor = quem vendeu o lote na compra
            sqlWhere += " and co.id_pessoa = ? ";
            valores.push(filtros.id_fornecedor);
        }

        let sqlLimite = "";
        if (filtros.limite > 0) {
            sqlLimite = " limit ? ";
            valores.push(filtros.limite);
        }

        let sql = `select pr.id_produto, pr.nome,
                          coalesce(c.nome, c.descricao) as categoria,
                          m.nome as marca,
                          coalesce(pj.nome_fantasia, pj.razao_social,
                                   'Sem fornecedor') as fornecedor,
                          sum(ip.itens_qntd) as quantidade,
                          sum(ip.itens_valor) as valor,
                          count(distinct pe.id_pedido) as pedidos
                     from tb_item_pedido ip
                    inner join tb_pedido pe
                       on pe.id_pedido = ip.id_pedido
                    inner join tb_produto pr
                       on pr.id_produto = ip.id_produto
                    inner join tb_categoria c
                       on c.id_categoria = pr.id_categoria
                    inner join tb_marca m
                       on m.id_marca = pr.id_marca
                     left join tb_item_compra ic
                       on ic.id_lote = ip.id_lote
                     left join tb_compra co
                       on co.id_compra = ic.id_compra
                     left join tb_pessoa_juridica pj
                       on pj.id_pessoa = co.id_pessoa
                   ${sqlWhere}
                    group by pr.id_produto, pr.nome,
                             c.nome, c.descricao, m.nome,
                             pj.id_pessoa, pj.nome_fantasia,
                             pj.razao_social
                    order by quantidade desc, valor desc
                   ${sqlLimite}`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioMaisVendidosModel();
            item.produto = rows[i]["nome"];
            item.categoria = rows[i]["categoria"];
            item.marca = rows[i]["marca"];
            item.fornecedor = rows[i]["fornecedor"];
            item.quantidade = Number(rows[i]["quantidade"]);
            item.valor = Number(rows[i]["valor"]);
            item.pedidos = Number(rows[i]["pedidos"]);
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioMaisVendidosModel;
