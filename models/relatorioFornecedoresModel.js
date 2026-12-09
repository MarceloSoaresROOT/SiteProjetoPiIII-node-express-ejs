const Database = require("../db/database");

const banco = new Database();

// Relatório: LISTA DE FORNECEDORES
// Cada objeto é um fornecedor.
// Categorias = categorias dos produtos que o fornecedor
// já entregou (pelas compras).
class RelatorioFornecedoresModel {

    #nomeFantasia;
    #razaoSocial;
    #cnpj;
    #telefone;
    #email;
    #ativo;
    #compras;
    #categorias;

    get nomeFantasia() { return this.#nomeFantasia; }
    set nomeFantasia(value) { this.#nomeFantasia = value; }

    get razaoSocial() { return this.#razaoSocial; }
    set razaoSocial(value) { this.#razaoSocial = value; }

    get cnpj() { return this.#cnpj; }
    set cnpj(value) { this.#cnpj = value; }

    get telefone() { return this.#telefone; }
    set telefone(value) { this.#telefone = value; }

    get email() { return this.#email; }
    set email(value) { this.#email = value; }

    // true = ativo, false = inativo
    get ativo() { return this.#ativo; }
    set ativo(value) { this.#ativo = value; }

    get compras() { return this.#compras; }
    set compras(value) { this.#compras = value; }

    get categorias() { return this.#categorias; }
    set categorias(value) { this.#categorias = value; }

    // filtros: id_categoria, situacao (S = ativos,
    //          N = inativos, T = todos)
    async listar(filtros) {

        let valores = [];
        let sqlWhere = " where 1 = 1 ";

        if (filtros.situacao == "S" || filtros.situacao == "N") {
            sqlWhere += " and p.ativo = ? ";
            valores.push(filtros.situacao);
        }
        if (filtros.id_categoria > 0) {
            // só quem já entregou produto dessa categoria
            sqlWhere += ` and exists (
                            select 1
                              from tb_compra co
                             inner join tb_item_compra ic
                                on ic.id_compra = co.id_compra
                             inner join tb_produto pr
                                on pr.id_produto = ic.id_produto
                             where co.id_pessoa = pj.id_pessoa
                               and pr.id_categoria = ?) `;
            valores.push(filtros.id_categoria);
        }

        let sql = `select pj.id_pessoa, pj.nome_fantasia,
                          pj.razao_social, pj.cnpj,
                          p.telefone, p.email, p.ativo,
                          (select count(*)
                             from tb_compra co
                            where co.id_pessoa = pj.id_pessoa)
                            as compras,
                          (select group_concat(distinct
                                    coalesce(c.nome, c.descricao)
                                    order by coalesce(c.nome, c.descricao)
                                    separator ', ')
                             from tb_compra co
                            inner join tb_item_compra ic
                               on ic.id_compra = co.id_compra
                            inner join tb_produto pr
                               on pr.id_produto = ic.id_produto
                            inner join tb_categoria c
                               on c.id_categoria = pr.id_categoria
                            where co.id_pessoa = pj.id_pessoa)
                            as categorias
                     from tb_pessoa_juridica pj
                    inner join tb_pessoa p
                       on p.id_pessoa = pj.id_pessoa
                   ${sqlWhere}
                    order by coalesce(pj.nome_fantasia,
                                      pj.razao_social)`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioFornecedoresModel();
            item.nomeFantasia = rows[i]["nome_fantasia"] || "-";
            item.razaoSocial = rows[i]["razao_social"];
            item.cnpj = rows[i]["cnpj"];
            item.telefone = rows[i]["telefone"] || "-";
            item.email = rows[i]["email"];
            item.ativo = rows[i]["ativo"] == "S";
            item.compras = Number(rows[i]["compras"]);
            item.categorias = rows[i]["categorias"] || "-";
            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioFornecedoresModel;
