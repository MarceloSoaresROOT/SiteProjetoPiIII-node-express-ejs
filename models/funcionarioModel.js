const Database = require("../db/database");

const conexao = new Database();

// Funcionário = tb_pessoa (tipo_pessoa = 'PF')
//             + tb_pessoa_fisica COM matrícula
// (cliente também é 'PF', mas não tem matrícula)
class FuncionarioModel {

    #id_pessoa;
    #nome;
    #email;
    #matricula;
    #cargo;

    constructor(id_pessoa, nome, email,
                matricula, cargo) {
        this.#id_pessoa = id_pessoa;
        this.#nome = nome;
        this.#email = email;
        this.#matricula = matricula;
        this.#cargo = cargo;
    }

    get id_pessoa() { return this.#id_pessoa; }
    set id_pessoa(id_pessoa) {
        this.#id_pessoa = id_pessoa;
    }

    get nome() { return this.#nome; }
    set nome(nome) { this.#nome = nome; }

    get email() { return this.#email; }
    set email(email) { this.#email = email; }

    get matricula() { return this.#matricula; }
    set matricula(matricula) {
        this.#matricula = matricula;
    }

    get cargo() { return this.#cargo; }
    set cargo(cargo) { this.#cargo = cargo; }

    // Confere e-mail e senha de um funcionário ATIVO.
    // Retorna o FuncionarioModel preenchido,
    // ou null se os dados estiverem errados.
    async autenticar(email, senha) {

        let sql = `
            SELECT p.id_pessoa, p.email,
                   pf.nome, pf.matricula, pf.cargo
              FROM tb_pessoa p
             INNER JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = p.id_pessoa
             WHERE p.email = ?
               AND p.senha = ?
               AND p.tipo_pessoa = 'PF'
               AND pf.matricula IS NOT NULL
               AND pf.matricula <> ''
               AND p.ativo = 'S'
        `;

        let valores = [email, senha];

        let rows = await conexao.ExecutaComando(
            sql, valores
        );

        if (rows.length > 0) {
            let row = rows[0];

            return new FuncionarioModel(
                row["id_pessoa"],
                row["nome"],
                row["email"],
                row["matricula"],
                row["cargo"]
            );
        }

        return null;
    }

    // Lista os funcionários ativos
    // (usado nos filtros dos relatórios)
    async listarFuncionarios() {

        let sql = `
            SELECT p.id_pessoa, p.email,
                   pf.nome, pf.matricula, pf.cargo
              FROM tb_pessoa p
             INNER JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = p.id_pessoa
             WHERE p.tipo_pessoa = 'PF'
               AND pf.matricula IS NOT NULL
               AND pf.matricula <> ''
               AND p.ativo = 'S'
             ORDER BY pf.nome
        `;

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(new FuncionarioModel(
                rows[i]["id_pessoa"],
                rows[i]["nome"],
                rows[i]["email"],
                rows[i]["matricula"],
                rows[i]["cargo"]
            ));
        }

        return lista;
    }

    // Objeto simples para guardar na sessão
    // (a sessão não guarda campos privados #)
    paraSessao() {
        return {
            id_pessoa: this.#id_pessoa,
            nome: this.#nome,
            email: this.#email,
            cargo: this.#cargo
        };
    }
}

module.exports = FuncionarioModel;
