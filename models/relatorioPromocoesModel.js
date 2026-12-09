const Database = require("../db/database");

const banco = new Database();

// Relatório: PRODUTOS QUE MAIS ENTRARAM EM PROMOÇÃO
// Cada objeto é um produto.
// Conta a promoção se o período dela encosta no
// período escolhido.
class RelatorioPromocoesModel {

    #produto;
    #categoria;
    #promocoes;
    #lotes;
    #unidades;
    #maiorDesconto;
    #menorPreco;
    #preco;

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get categoria() { return this.#categoria; }
    set categoria(value) { this.#categoria = value; }

    get promocoes() { return this.#promocoes; }
    set promocoes(value) { this.#promocoes = value; }

    get lotes() { return this.#lotes; }
    set lotes(value) { this.#lotes = value; }

    get unidades() { return this.#unidades; }
    set unidades(value) { this.#unidades = value; }

    get maiorDesconto() { return this.#maiorDesconto; }
    set maiorDesconto(value) { this.#maiorDesconto = value; }

    get menorPreco() { return this.#menorPreco; }
    set menorPreco(value) { this.#menorPreco = value; }

    get preco() { return this.#preco; }
    set preco(value) { this.#preco = value; }

    // filtros: inicio, fim, id_categoria
    async listar(filtros) {

        // promoção que começou até o fim do período
        // e terminou depois do início dele
        let valores = [filtros.fim, filtros.inicio];
        let sqlWhere = ` where pm.data_inicio <= ?
                           and pm.data_fim >= ? `;

        if (filtros.id_categoria > 0) {
            sqlWhere += " and pr.id_categoria = ? ";
            valores.push(filtros.id_categoria);
        }

        let sql = `select pr.id_produto, pr.nome,
                          coalesce(c.nome, c.descricao) as categoria,
                          count(distinct pm.id_promocao) as promocoes,
                          count(distinct ip.id_lote) as lotes,
                          sum(ip.itens_qntd) as unidades,
                          max(pm.percentual_desconto) as maior_desconto,
                          min(ip.itens_valor) as menor_preco,
                          pr.preco
                     from tb_item_promocao ip
                    inner join tb_promocao pm
                       on pm.id_promocao = ip.id_promocao
                    inner join tb_lote l
                       on l.id_lote = ip.id_lote
                    inner join tb_produto pr
                       on pr.id_produto = l.id_produto
                    inner join tb_categoria c
                       on c.id_categoria = pr.id_categoria
                   ${sqlWhere}
                    group by pr.id_produto, pr.nome, pr.preco,
                             c.nome, c.descricao
                    order by promocoes desc, unidades desc`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioPromocoesModel();
            item.produto = rows[i]["nome"];
            item.categoria = rows[i]["categoria"];
            item.promocoes = Number(rows[i]["promocoes"]);
            item.lotes = Number(rows[i]["lotes"]);
            item.unidades = Number(rows[i]["unidades"]);
            item.maiorDesconto = Number(rows[i]["maior_desconto"]);
            item.menorPreco = Number(rows[i]["menor_preco"]);
            item.preco = Number(rows[i]["preco"]);
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioPromocoesModel;
