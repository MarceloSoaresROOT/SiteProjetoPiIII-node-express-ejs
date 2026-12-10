const Database = require("../db/database");

const banco = new Database();

// Relatório: LISTA DE PESSOAS (pessoas físicas)
class RelatorioPessoasModel {

    #nome;
    #cpf;
    #email;
    #telefone;
    #ativo;
    #tipo;
    #matricula;
    #cargo;
    #admissao;
    #endereco;

    get nome() { return this.#nome; }
    set nome(value) { this.#nome = value; }

    get cpf() { return this.#cpf; }
    set cpf(value) { this.#cpf = value; }

    get email() { return this.#email; }
    set email(value) { this.#email = value; }

    get telefone() { return this.#telefone; }
    set telefone(value) { this.#telefone = value; }

    // true = ativo, false = inativo
    get ativo() { return this.#ativo; }
    set ativo(value) { this.#ativo = value; }

    // "Cliente" ou "Funcionário"
    get tipo() { return this.#tipo; }
    set tipo(value) { this.#tipo = value; }

    get matricula() { return this.#matricula; }
    set matricula(value) { this.#matricula = value; }

    get cargo() { return this.#cargo; }
    set cargo(value) { this.#cargo = value; }

    get admissao() { return this.#admissao; }
    set admissao(value) { this.#admissao = value; }

    // endereço principal (tb_endereco.principal = 'S')
    get endereco() { return this.#endereco; }
    set endereco(value) { this.#endereco = value; }

    // Monta o texto do endereço: "Rua A, 10 - Centro - Cidade/UF"
    static textoEndereco(row) {
        if (row["logradouro"] == null) {
            return "-";
        }
        let texto = row["logradouro"];
        if (row["numero"]) texto += ", " + row["numero"];
        if (row["complemento"]) texto += " (" + row["complemento"] + ")";
        if (row["bairro"]) texto += " - " + row["bairro"];
        texto += " - " + row["cidade"] + "/" + row["uf"];
        if (row["cep"]) texto += " - CEP " + row["cep"];
        return texto;
    }

    // filtros: tipo (todos / clientes / funcionarios), nome
    async listar(filtros) {

        let valores = [];
        let sqlWhere = " where p.tipo_pessoa = 'PF' ";

        if (filtros.tipo == "funcionarios") {
            sqlWhere += ` and pf.matricula is not null
                          and pf.matricula <> '' `;
        }
        if (filtros.tipo == "clientes") {
            sqlWhere += ` and (pf.matricula is null
                               or pf.matricula = '') `;
        }
        if (filtros.nome != "") {
            sqlWhere += " and pf.nome like ? ";
            valores.push("%" + filtros.nome + "%");
        }

        // pessoas físicas (clientes e funcionários)
        let sql = `select pf.id_pessoa, pf.nome,
                          pf.cpf as documento,
                          p.email, p.telefone, p.ativo,
                          pf.matricula, pf.cargo,
                          date_format(pf.data_admissao, '%d/%m/%Y')
                            as admissao_br,
                          e.logradouro, e.numero, e.complemento,
                          e.bairro, e.cidade, e.uf, e.cep
                     from tb_pessoa_fisica pf
                    inner join tb_pessoa p
                       on p.id_pessoa = pf.id_pessoa
                     left join tb_endereco e
                       on e.id_pessoa = p.id_pessoa
                      and e.principal = 'S'
                   ${sqlWhere}`;

        // clientes pessoa jurídica (não entram no filtro "funcionários")
        if (filtros.tipo != "funcionarios") {
            let wherePJ = ` where p.tipo_pessoa = 'PJ'
                              and pj.tipo_cadastro = 'CLIENTE' `;

            if (filtros.nome != "") {
                wherePJ += ` and (pj.razao_social like ?
                                  or pj.nome_fantasia like ?) `;
                valores.push("%" + filtros.nome + "%");
                valores.push("%" + filtros.nome + "%");
            }

            sql += ` union all
                     select pj.id_pessoa,
                            coalesce(pj.nome_fantasia, pj.razao_social)
                              as nome,
                            pj.cnpj as documento,
                            p.email, p.telefone, p.ativo,
                            null as matricula, null as cargo,
                            null as admissao_br,
                            e.logradouro, e.numero, e.complemento,
                            e.bairro, e.cidade, e.uf, e.cep
                       from tb_pessoa_juridica pj
                      inner join tb_pessoa p
                         on p.id_pessoa = pj.id_pessoa
                       left join tb_endereco e
                         on e.id_pessoa = p.id_pessoa
                        and e.principal = 'S'
                     ${wherePJ}`;
        }

        sql += " order by nome";

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioPessoasModel();
            item.nome = rows[i]["nome"];
            item.cpf = rows[i]["documento"];
            item.email = rows[i]["email"];
            item.telefone = rows[i]["telefone"] || "-";
            item.ativo = rows[i]["ativo"] == "S";
            item.endereco = RelatorioPessoasModel.textoEndereco(rows[i]);

            let matricula = rows[i]["matricula"];

            if (matricula != null && matricula != "") {
                item.tipo = "Funcionário";
                item.matricula = matricula;
                item.cargo = rows[i]["cargo"] || "-";
                item.admissao = rows[i]["admissao_br"] || "-";
            }
            else {
                item.tipo = "Cliente";
                item.matricula = "-";
                item.cargo = "-";
                item.admissao = "-";
            }

            lista.push(item);
        }

        return lista;
    }
}

module.exports = RelatorioPessoasModel;
