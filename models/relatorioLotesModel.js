const Database = require("../db/database");

const banco = new Database();

// Relatório: SITUAÇÃO DOS LOTES
// Cada objeto é um lote.
// Mostra se o lote já está em promoção e quanto se perde
// se ele precisar ser descartado.
// Fornecedor do lote = fornecedor da compra que criou o lote.
class RelatorioLotesModel {

    #loteId;
    #lote;
    #produto;
    #categoria;
    #fornecedor;
    #validade;
    #dias;
    #quantidade;
    #preco;
    #custo;
    #emRisco;
    #emPromocao;

    get loteId() { return this.#loteId; }
    set loteId(value) { this.#loteId = value; }

    get lote() { return this.#lote; }
    set lote(value) { this.#lote = value; }

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get categoria() { return this.#categoria; }
    set categoria(value) { this.#categoria = value; }

    get fornecedor() { return this.#fornecedor; }
    set fornecedor(value) { this.#fornecedor = value; }

    get validade() { return this.#validade; }
    set validade(value) { this.#validade = value; }

    // dias até vencer (negativo = já venceu)
    get dias() { return this.#dias; }
    set dias(value) { this.#dias = value; }

    get quantidade() { return this.#quantidade; }
    set quantidade(value) { this.#quantidade = value; }

    get preco() { return this.#preco; }
    set preco(value) { this.#preco = value; }

    // custo unitário pago na compra (null = sem custo)
    get custo() { return this.#custo; }
    set custo(value) { this.#custo = value; }

    // quanto se perde se o lote inteiro for descartado
    get emRisco() { return this.#emRisco; }
    set emRisco(value) { this.#emRisco = value; }

    get emPromocao() { return this.#emPromocao; }
    set emPromocao(value) { this.#emPromocao = value; }

    // filtros: hoje, inicio e fim (período de VALIDADE),
    //          estoque (todos / com / zerados),
    //          id_categoria, id_fornecedor, id_produto
    async listar(filtros) {

        let valores = [filtros.hoje, filtros.hoje,
                       filtros.inicio, filtros.fim];

        let sqlWhere = ` where l.data_validade >= ?
                           and l.data_validade <= ? `;

        if (filtros.estoque == "com") {
            sqlWhere += " and l.quantidade_atual > 0 ";
        }
        if (filtros.estoque == "zerados") {
            sqlWhere += " and l.quantidade_atual = 0 ";
        }
        if (filtros.id_categoria > 0) {
            sqlWhere += " and pr.id_categoria = ? ";
            valores.push(filtros.id_categoria);
        }
        if (filtros.id_fornecedor > 0) {
            sqlWhere += " and co.id_pessoa = ? ";
            valores.push(filtros.id_fornecedor);
        }
        if (filtros.id_produto > 0) {
            sqlWhere += " and pr.id_produto = ? ";
            valores.push(filtros.id_produto);
        }

        let sql = `select l.id_lote, l.numero_lote,
                          l.quantidade_atual,
                          date_format(l.data_validade, '%d/%m/%Y')
                            as validade_br,
                          datediff(l.data_validade, ?) as dias,
                          pr.nome, pr.preco,
                          coalesce(c.nome, c.descricao) as categoria,
                          coalesce(pj.nome_fantasia, pj.razao_social,
                                   'Sem fornecedor') as fornecedor,
                          ic.itens_valor as custo,
                          (select count(*)
                             from tb_item_promocao ipr
                            inner join tb_promocao pm
                               on pm.id_promocao = ipr.id_promocao
                            where ipr.id_lote = l.id_lote
                              and pm.ativa = 'S'
                              and pm.data_fim >= ?)
                            as em_promocao
                     from tb_lote l
                    inner join tb_produto pr
                       on pr.id_produto = l.id_produto
                    inner join tb_categoria c
                       on c.id_categoria = pr.id_categoria
                     left join tb_item_compra ic
                       on ic.id_lote = l.id_lote
                     left join tb_compra co
                       on co.id_compra = ic.id_compra
                     left join tb_pessoa_juridica pj
                       on pj.id_pessoa = co.id_pessoa
                   ${sqlWhere}
                    order by l.data_validade, pr.nome`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioLotesModel();
            item.loteId = rows[i]["id_lote"];
            item.lote = rows[i]["numero_lote"];
            item.produto = rows[i]["nome"];
            item.categoria = rows[i]["categoria"];
            item.fornecedor = rows[i]["fornecedor"];
            item.validade = rows[i]["validade_br"];
            item.dias = Number(rows[i]["dias"]);
            item.quantidade = Number(rows[i]["quantidade_atual"]);
            item.preco = Number(rows[i]["preco"]);

            if (rows[i]["custo"] == null) {
                item.custo = null;
            }
            else {
                item.custo = Number(rows[i]["custo"]);
            }

            // em risco: só lotes com estoque e com custo
            if (item.custo == null || item.quantidade == 0) {
                item.emRisco = null;
            }
            else {
                item.emRisco = Math.round(
                    item.quantidade * item.custo * 100) / 100;
            }

            item.emPromocao = Number(rows[i]["em_promocao"]) > 0;
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioLotesModel;
