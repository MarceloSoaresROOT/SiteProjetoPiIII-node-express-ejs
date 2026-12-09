const Database = require("../db/database");

const banco = new Database();

// Relatório: POSIÇÃO DE ESTOQUE
// Cada objeto é um produto.
//   estoque        = soma dos lotes do produto
//   valor a custo  = quantidade x custo da compra do lote
//   valor de venda = estoque x preço atual
class RelatorioEstoqueModel {

    #produto;
    #categoria;
    #marca;
    #estoque;
    #qntCadastro;
    #lotes;
    #validadeProxima;
    #preco;
    #valorCusto;
    #valorVenda;
    #diferenca;
    #qtdSemCusto;

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get categoria() { return this.#categoria; }
    set categoria(value) { this.#categoria = value; }

    get marca() { return this.#marca; }
    set marca(value) { this.#marca = value; }

    get estoque() { return this.#estoque; }
    set estoque(value) { this.#estoque = value; }

    // quantidade que está no cadastro do produto (tb_produto.qnt)
    get qntCadastro() { return this.#qntCadastro; }
    set qntCadastro(value) { this.#qntCadastro = value; }

    get lotes() { return this.#lotes; }
    set lotes(value) { this.#lotes = value; }

    get validadeProxima() { return this.#validadeProxima; }
    set validadeProxima(value) { this.#validadeProxima = value; }

    get preco() { return this.#preco; }
    set preco(value) { this.#preco = value; }

    get valorCusto() { return this.#valorCusto; }
    set valorCusto(value) { this.#valorCusto = value; }

    get valorVenda() { return this.#valorVenda; }
    set valorVenda(value) { this.#valorVenda = value; }

    get diferenca() { return this.#diferenca; }
    set diferenca(value) { this.#diferenca = value; }

    // unidades de lotes que não têm custo de compra
    get qtdSemCusto() { return this.#qtdSemCusto; }
    set qtdSemCusto(value) { this.#qtdSemCusto = value; }

    // filtros: id_categoria, id_marca, zerados (true/false)
    async listar(filtros) {

        let valores = [];
        let sqlWhere = " where 1 = 1 ";

        if (filtros.id_categoria > 0) {
            sqlWhere += " and pr.id_categoria = ? ";
            valores.push(filtros.id_categoria);
        }
        if (filtros.id_marca > 0) {
            sqlWhere += " and pr.id_marca = ? ";
            valores.push(filtros.id_marca);
        }

        // sem "mostrar zerados": só produtos com estoque
        let sqlHaving = "";
        if (!filtros.zerados) {
            sqlHaving = " having estoque > 0 ";
        }

        let sql = `select pr.id_produto, pr.nome, pr.preco,
                          pr.qnt as qnt_cadastro,
                          coalesce(c.nome, c.descricao) as categoria,
                          m.nome as marca,
                          coalesce(sum(l.quantidade_atual), 0)
                            as estoque,
                          sum(case when l.quantidade_atual > 0
                                   then 1 else 0 end) as lotes,
                          date_format(min(case
                              when l.quantidade_atual > 0
                              then l.data_validade end), '%d/%m/%Y')
                            as validade_proxima,
                          coalesce(sum(l.quantidade_atual
                                       * ic.itens_valor), 0)
                            as valor_custo,
                          coalesce(sum(case when ic.id_lote is not null
                                            then l.quantidade_atual
                                            else 0 end), 0)
                            as qtd_com_custo
                     from tb_produto pr
                    inner join tb_categoria c
                       on c.id_categoria = pr.id_categoria
                    inner join tb_marca m
                       on m.id_marca = pr.id_marca
                     left join tb_lote l
                       on l.id_produto = pr.id_produto
                     left join tb_item_compra ic
                       on ic.id_lote = l.id_lote
                   ${sqlWhere}
                    group by pr.id_produto, pr.nome, pr.preco,
                             pr.qnt, c.nome, c.descricao, m.nome
                   ${sqlHaving}
                    order by valor_custo desc, pr.nome`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let estoque = Number(rows[i]["estoque"]);
            let preco = Number(rows[i]["preco"]);
            let custo = Number(rows[i]["valor_custo"]);
            let qtdComCusto = Number(rows[i]["qtd_com_custo"]);

            let item = new RelatorioEstoqueModel();
            item.produto = rows[i]["nome"];
            item.categoria = rows[i]["categoria"];
            item.marca = rows[i]["marca"];
            item.estoque = estoque;
            item.qntCadastro = Number(rows[i]["qnt_cadastro"]);
            item.lotes = Number(rows[i]["lotes"]);
            item.validadeProxima = rows[i]["validade_proxima"] || "-";
            item.preco = preco;

            // valores arredondados para 2 casas (centavos)
            item.valorCusto = Math.round(custo * 100) / 100;
            item.valorVenda = Math.round(estoque * preco * 100) / 100;

            // diferença só dos lotes que têm custo,
            // para não "inventar" lucro
            item.diferenca = Math.round(
                (qtdComCusto * preco - custo) * 100) / 100;

            item.qtdSemCusto = estoque - qtdComCusto;
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioEstoqueModel;
