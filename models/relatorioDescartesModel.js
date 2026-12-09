const Database = require("../db/database");

const banco = new Database();

// Relatório: DESCARTES NO PERÍODO
// Cada objeto é um lote descartado.
// Prejuízo = quantidade x custo unitário da compra do lote.
class RelatorioDescartesModel {

    #descarteId;
    #data;
    #produto;
    #lote;
    #validade;
    #quantidade;
    #motivo;
    #observacao;
    #funcionario;
    #fornecedor;
    #custo;
    #prejuizo;

    get descarteId() { return this.#descarteId; }
    set descarteId(value) { this.#descarteId = value; }

    get data() { return this.#data; }
    set data(value) { this.#data = value; }

    get produto() { return this.#produto; }
    set produto(value) { this.#produto = value; }

    get lote() { return this.#lote; }
    set lote(value) { this.#lote = value; }

    get validade() { return this.#validade; }
    set validade(value) { this.#validade = value; }

    get quantidade() { return this.#quantidade; }
    set quantidade(value) { this.#quantidade = value; }

    get motivo() { return this.#motivo; }
    set motivo(value) { this.#motivo = value; }

    get observacao() { return this.#observacao; }
    set observacao(value) { this.#observacao = value; }

    get funcionario() { return this.#funcionario; }
    set funcionario(value) { this.#funcionario = value; }

    get fornecedor() { return this.#fornecedor; }
    set fornecedor(value) { this.#fornecedor = value; }

    // custo unitário pago na compra (null = sem custo)
    get custo() { return this.#custo; }
    set custo(value) { this.#custo = value; }

    get prejuizo() { return this.#prejuizo; }
    set prejuizo(value) { this.#prejuizo = value; }

    // filtros: inicio, fim, id_fornecedor, id_funcionario,
    //          motivo, prejuizo_min, prejuizo_max
    async listar(filtros) {

        let valores = [filtros.inicio, filtros.fim];
        let sqlWhere = ` where d.data_descarte >= ?
                           and d.data_descarte <
                               date_add(?, interval 1 day) `;

        if (filtros.id_fornecedor > 0) {
            sqlWhere += " and co.id_pessoa = ? ";
            valores.push(filtros.id_fornecedor);
        }
        if (filtros.id_funcionario > 0) {
            sqlWhere += " and d.id_funcionario = ? ";
            valores.push(filtros.id_funcionario);
        }
        if (filtros.motivo != "") {
            sqlWhere += " and idc.motivo = ? ";
            valores.push(filtros.motivo);
        }
        // o filtro de prejuízo vale para cada linha
        if (filtros.prejuizo_min != null) {
            sqlWhere += " and idc.itens_qntd * ic.itens_valor >= ? ";
            valores.push(filtros.prejuizo_min);
        }
        if (filtros.prejuizo_max != null) {
            sqlWhere += " and idc.itens_qntd * ic.itens_valor <= ? ";
            valores.push(filtros.prejuizo_max);
        }

        let sql = `select d.id_descarte,
                          date_format(d.data_descarte,
                                      '%d/%m/%Y %H:%i') as data_br,
                          pr.nome, l.numero_lote,
                          date_format(l.data_validade, '%d/%m/%Y')
                            as validade_br,
                          idc.itens_qntd, idc.motivo,
                          idc.observacao,
                          pf.nome as funcionario,
                          coalesce(pj.nome_fantasia, pj.razao_social,
                                   'Sem fornecedor') as fornecedor,
                          ic.itens_valor as custo,
                          idc.itens_qntd * ic.itens_valor
                            as prejuizo
                     from tb_item_descarte idc
                    inner join tb_descarte d
                       on d.id_descarte = idc.id_descarte
                    inner join tb_produto pr
                       on pr.id_produto = idc.id_produto
                    inner join tb_lote l
                       on l.id_lote = idc.id_lote
                    inner join tb_pessoa_fisica pf
                       on pf.id_pessoa = d.id_funcionario
                     left join tb_item_compra ic
                       on ic.id_lote = idc.id_lote
                     left join tb_compra co
                       on co.id_compra = ic.id_compra
                     left join tb_pessoa_juridica pj
                       on pj.id_pessoa = co.id_pessoa
                   ${sqlWhere}
                    order by d.data_descarte desc,
                             d.id_descarte desc, pr.nome`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioDescartesModel();
            item.descarteId = rows[i]["id_descarte"];
            item.data = rows[i]["data_br"];
            item.produto = rows[i]["nome"];
            item.lote = rows[i]["numero_lote"];
            item.validade = rows[i]["validade_br"];
            item.quantidade = Number(rows[i]["itens_qntd"]);
            item.motivo = rows[i]["motivo"];
            item.observacao = rows[i]["observacao"] || "";
            item.funcionario = rows[i]["funcionario"];
            item.fornecedor = rows[i]["fornecedor"];

            // lote que não veio de compra não tem custo
            if (rows[i]["custo"] == null) {
                item.custo = null;
            }
            else {
                item.custo = Number(rows[i]["custo"]);
            }

            if (rows[i]["prejuizo"] == null) {
                item.prejuizo = null;
            }
            else {
                item.prejuizo = Number(rows[i]["prejuizo"]);
            }

            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioDescartesModel;
