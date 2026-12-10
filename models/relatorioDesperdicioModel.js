const Database = require("../db/database");

const banco = new Database();

// Relatório: RANKING DE DESPERDÍCIO
class RelatorioDesperdicioModel {

    #produto;
    #categoria;
    #descartes;
    #quantidade;
    #valor;
    #qtdSemCusto;

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get categoria() { return this.#categoria; }
    set categoria(value) { this.#categoria = value; }

    get descartes() { return this.#descartes; }
    set descartes(value) { this.#descartes = value; }

    get quantidade() { return this.#quantidade; }
    set quantidade(value) { this.#quantidade = value; }

    get valor() { return this.#valor; }
    set valor(value) { this.#valor = value; }

    // unidades de lotes que não têm custo de compra
    get qtdSemCusto() { return this.#qtdSemCusto; }
    set qtdSemCusto(value) { this.#qtdSemCusto = value; }

    // filtros: inicio, fim, id_categoria, id_fornecedor, id_funcionario, motivo
    async listar(filtros) {

        let valores = [filtros.inicio, filtros.fim];
        let sqlWhere = ` where d.data_descarte >= ?
                           and d.data_descarte <
                               date_add(?, interval 1 day) `;

        if (filtros.id_categoria > 0) {
            sqlWhere += " and pr.id_categoria = ? ";
            valores.push(filtros.id_categoria);
        }
        if (filtros.id_fornecedor > 0) {
            sqlWhere += " and co.id_pessoa = ? ";
            valores.push(filtros.id_fornecedor);
        }
        if (filtros.id_funcionario > 0) {
            sqlWhere += " and d.id_funcionario = ? ";
            valores.push(filtros.id_funcionario);
        }
        if (filtros.motivo) {
            sqlWhere += " and idc.motivo = ? ";
            valores.push(filtros.motivo);
        }

        let sql = `select pr.id_produto, pr.nome,
                          coalesce(c.nome, c.descricao) as categoria,
                          count(distinct idc.id_descarte) as descartes,
                          sum(idc.itens_qntd) as quantidade,
                          coalesce(sum(idc.itens_qntd
                                       * ic.itens_valor), 0)
                            as valor,
                          sum(case when ic.id_lote is null
                                   then idc.itens_qntd
                                   else 0 end)
                            as qtd_sem_custo
                     from tb_item_descarte idc
                    inner join tb_descarte d
                       on d.id_descarte = idc.id_descarte
                    inner join tb_produto pr
                       on pr.id_produto = idc.id_produto
                    inner join tb_categoria c
                       on c.id_categoria = pr.id_categoria
                     left join tb_item_compra ic
                       on ic.id_lote = idc.id_lote
                     left join tb_compra co
                       on co.id_compra = ic.id_compra
                   ${sqlWhere}
                    group by pr.id_produto, pr.nome,
                             c.nome, c.descricao
                    order by valor desc, quantidade desc`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioDesperdicioModel();
            item.produto = rows[i]["nome"];
            item.categoria = rows[i]["categoria"];
            item.descartes = Number(rows[i]["descartes"]);
            item.quantidade = Number(rows[i]["quantidade"]);
            item.valor = Number(rows[i]["valor"]);
            item.qtdSemCusto = Number(rows[i]["qtd_sem_custo"]);
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioDesperdicioModel;
