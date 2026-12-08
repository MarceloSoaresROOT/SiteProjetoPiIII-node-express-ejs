const Database = require("../db/database");

const conexao = new Database();

// tb_pessoa_fisica
// Funcionário = tem matrícula (e cargo)
// Cliente = matrícula, cargo e data_admissao ficam NULL
class PessoaFisicaModel {

    #id_pessoa;
    #nome;
    #cpf;
    #nascimento;
    #email;
    #matricula;
    #cargo;

    constructor(id_pessoa, nome, cpf, nascimento,
                email, matricula, cargo) {
        this.#id_pessoa = id_pessoa;
        this.#nome = nome;
        this.#cpf = cpf;
        this.#nascimento = nascimento;
        this.#email = email;
        this.#matricula = matricula;
        this.#cargo = cargo;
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

    // Grava em tb_pessoa_fisica usando o id_pessoa que veio do PessoaModel.
    // Se não tiver matrícula (cliente), matrícula, cargo e data_admissao vão NULL.
    async gravar() {

        let ehFuncionario = this.#matricula !== null
            && this.#matricula !== undefined
            && this.#matricula !== "";

        let sql = `
            INSERT INTO tb_pessoa_fisica
                (id_pessoa, nome, cpf, data_nascimento,
                 matricula, cargo, data_admissao)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        let valores = [
            this.#id_pessoa,
            this.#nome,
            this.#cpf,
            this.#nascimento || null,
            ehFuncionario ? this.#matricula : null,
            ehFuncionario ? this.#cargo : null,
            ehFuncionario ? new Date() : null
        ];

        let result = await conexao.ExecutaComandoNonQuery(sql, valores);

        return result;
    }

    // Verifica se já existe pessoa física com esse CPF
    async cpfExiste(cpf) {

        let rows = await conexao.ExecutaComando(
            "SELECT id_pessoa FROM tb_pessoa_fisica WHERE cpf = ?",
            [cpf]
        );

        return rows.length > 0;
    }

    // Confere e-mail e senha de um funcionário ATIVO.
    // Retorna o PessoaFisicaModel preenchido, ou null se estiver errado.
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

    // Confere e-mail e senha de um cliente ATIVO (não exige matrícula).
    // Retorna o PessoaFisicaModel preenchido, ou null se estiver errado.
    async autenticarCliente(email, senha) {

        let sql = `
            SELECT p.id_pessoa, p.email,
                   pf.nome, pf.matricula, pf.cargo
              FROM tb_pessoa p
             INNER JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = p.id_pessoa
             WHERE p.email = ?
               AND p.senha = ?
               AND p.tipo_pessoa = 'PF'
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

    // Lista os funcionários ativos (usado nos filtros dos relatórios)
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
            lista.push(new PessoaFisicaModel(
                rows[i]["id_pessoa"],
                rows[i]["nome"],
                null,
                null,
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

module.exports = PessoaFisicaModel;