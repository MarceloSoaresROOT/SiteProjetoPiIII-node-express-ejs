const Database = require("../db/database");

const conexao = new Database();

// tb_pessoa
class PessoaModel {

    #id_pessoa;
    #email;
    #senha;
    #telefone;
    #tipo_pessoa;
    #ativo;

    constructor(id_pessoa, email, senha, telefone,
                tipo_pessoa, ativo) {
        this.#id_pessoa = id_pessoa;
        this.#email = email;
        this.#senha = senha;
        this.#telefone = telefone;
        this.#tipo_pessoa = tipo_pessoa;
        this.#ativo = ativo;
    }

    get id_pessoa() { return this.#id_pessoa; }
    set id_pessoa(id_pessoa) { this.#id_pessoa = id_pessoa; }

    get email() { return this.#email; }
    set email(email) { this.#email = email; }

    get senha() { return this.#senha; }
    set senha(senha) { this.#senha = senha; }

    get telefone() { return this.#telefone; }
    set telefone(telefone) { this.#telefone = telefone; }

    get tipo_pessoa() { return this.#tipo_pessoa; }
    set tipo_pessoa(tipo_pessoa) { this.#tipo_pessoa = tipo_pessoa; }

    get ativo() { return this.#ativo; }
    set ativo(ativo) { this.#ativo = ativo; }

    // Grava em tb_pessoa e devolve o id_pessoa criado (0 se falhar)
    async cadastrar() {

        let sql = `
            INSERT INTO tb_pessoa
                (email, senha, telefone, tipo_pessoa, ativo)
            VALUES (?, ?, ?, ?, ?)
        `;

        let valores = [
            this.#email,
            this.#senha,
            this.#telefone || null,
            this.#tipo_pessoa || 'PF',
            this.#ativo || 'S'
        ];

        let idPessoa = await conexao.ExecutaComandoLastInserted(
            sql, valores
        );

        if (idPessoa) {
            this.#id_pessoa = idPessoa;
            return idPessoa;
        }

        return 0;
    }

    // Verifica se já existe pessoa com esse e-mail
    async emailExiste(email) {

        let rows = await conexao.ExecutaComando(
            "SELECT id_pessoa FROM tb_pessoa WHERE email = ?",
            [email]
        );

        return rows.length > 0;
    }
      async deletar() {

        let result = await conexao.ExecutaComandoNonQuery(
            "DELETE FROM tb_pessoa WHERE id_pessoa = ?",
            [this.#id_pessoa]
        );

        return result;
    }
}

module.exports = PessoaModel;