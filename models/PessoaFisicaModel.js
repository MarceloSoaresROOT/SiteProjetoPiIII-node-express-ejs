const Database = require("../db/database");

const conexao = new Database();

// tb_pessoa_fisica
class PessoaFisicaModel {

    #id_pessoa;
    #nome;
    #cpf;
    #nascimento;
    #email;
    #matricula;
    #cargo;
    #telefone;

    // telefone é opcional (8º parâmetro) para não quebrar os "new" que já existem
    constructor(id_pessoa, nome, cpf, nascimento,
        email, matricula, cargo, telefone) {
        this.#id_pessoa = id_pessoa;
        this.#nome = nome;
        this.#cpf = cpf;
        this.#nascimento = nascimento;
        this.#email = email;
        this.#matricula = matricula;
        this.#cargo = cargo;
        this.#telefone = telefone;
    }

    get id_pessoa() { return this.#id_pessoa; }
    set id_pessoa(id_pessoa) { this.#id_pessoa = id_pessoa; }

    get nome() { return this.#nome; }
    set nome(nome) { this.#nome = nome; }

    get cpf() { return this.#cpf; }
    set cpf(cpf) { this.#cpf = cpf; }

    get nascimento() { return this.#nascimento; }
    set nascimento(nascimento) { this.#nascimento = nascimento; }

    get email() { return this.#email; }
    set email(email) { this.#email = email; }

    get matricula() { return this.#matricula; }
    set matricula(matricula) { this.#matricula = matricula; }

    get cargo() { return this.#cargo; }
    set cargo(cargo) { this.#cargo = cargo; }

    get telefone() { return this.#telefone; }
    set telefone(telefone) { this.#telefone = telefone; }

    // Confere e-mail e senha de um funcionário ATIVO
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

        let rows = await conexao.ExecutaComando(sql, [email, senha]);

        if (rows.length > 0) {
            let row = rows[0];

            return new PessoaFisicaModel(
                row["id_pessoa"],
                row["nome"],
                null,
                null,
                row["email"],
                row["matricula"],
                row["cargo"]
            );
        }

        return null;
    }

    // Objeto simples para guardar na sessão (a sessão não guarda campos privados #)
    paraSessao() {
        return {
            id_pessoa: this.#id_pessoa,
            nome: this.#nome,
            email: this.#email,
            cargo: this.#cargo
        };
    }
}

module.exports = PessoaFisicaModel;
