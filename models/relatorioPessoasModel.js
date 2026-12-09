const Database = require("../db/database");

const banco = new Database();

// Relatório: LISTA DE PESSOAS (pessoas físicas)
// Cada objeto é uma pessoa.
// Funcionário = tem matrícula; cliente = não tem.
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

        let sql = `select pf.id_pessoa, pf.nome, pf.cpf,
                          p.email, p.telefone, p.ativo,
                          pf.matricula, pf.cargo,
                          date_format(pf.data_admissao, '%d/%m/%Y')
                            as admissao_br
                     from tb_pessoa_fisica pf
                    inner join tb_pessoa p
                       on p.id_pessoa = pf.id_pessoa
                   ${sqlWhere}
                    order by pf.nome`;

        let rows = await banco.ExecutaComando(sql, valores);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let item = new RelatorioPessoasModel();
            item.nome = rows[i]["nome"];
            item.cpf = rows[i]["cpf"];
            item.email = rows[i]["email"];
            item.telefone = rows[i]["telefone"] || "-";
            item.ativo = rows[i]["ativo"] == "S";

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
