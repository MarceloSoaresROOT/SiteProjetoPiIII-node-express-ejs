const Database = require("../db/database");

const banco = new Database();

class Endereco {
    #id_endereco;
    #id_pessoa;
    #cep;
    #logradouro;
    #numero;
    #complemento;
    #bairro;
    #cidade;
    #uf;
    #principal;

    constructor(id_endereco, id_pessoa, cep, logradouro, numero, complemento, bairro, cidade, uf, principal = "N") {
        this.#id_endereco = id_endereco;
        this.#id_pessoa = id_pessoa;
        this.#cep = cep;
        this.#logradouro = logradouro;
        this.#numero = numero;
        this.#complemento = complemento;
        this.#bairro = bairro;
        this.#cidade = cidade;
        this.#uf = uf;
        this.#principal = principal;
    }

    // Gets
    get id_endereco() { return this.#id_endereco; }
    get id_pessoa() { return this.#id_pessoa; }
    get cep() { return this.#cep; }
    get logradouro() { return this.#logradouro; }
    get numero() { return this.#numero; }
    get complemento() { return this.#complemento; }
    get bairro() { return this.#bairro; }
    get cidade() { return this.#cidade; }
    get uf() { return this.#uf; }
    get principal() { return this.#principal; }

    // Sets
    set id_endereco(v) { this.#id_endereco = v; }
    set id_pessoa(v) { this.#id_pessoa = v; }
    set cep(v) { this.#cep = v; }
    set logradouro(v) { this.#logradouro = v; }
    set numero(v) { this.#numero = v; }
    set complemento(v) { this.#complemento = v; }
    set bairro(v) { this.#bairro = v; }
    set cidade(v) { this.#cidade = v; }
    set uf(v) { this.#uf = v; }
    set principal(v) { this.#principal = v; }

    async cadastrar() {
        let sql = `insert into tb_endereco
                   (id_pessoa, cep, logradouro, numero, complemento, bairro, cidade, uf, principal)
                   values (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        let valores = [
            this.#id_pessoa, this.#cep, this.#logradouro, this.#numero,
            this.#complemento, this.#bairro, this.#cidade, this.#uf, this.#principal
        ];

        let result = await banco.ExecutaComandoLastInserted(sql, valores);

        if (result) {
            this.#id_endereco = result;
            return true;
        }

        return false;
    }

    // Altera um endereço (o cliente edita no "Meu perfil")
    async alterar() {
        let sql = `update tb_endereco
                      set cep = ?, logradouro = ?, numero = ?,
                          complemento = ?, bairro = ?, cidade = ?, uf = ?
                    where id_endereco = ?
                      and id_pessoa = ?`;

        let valores = [
            this.#cep, this.#logradouro, this.#numero, this.#complemento,
            this.#bairro, this.#cidade, this.#uf,
            this.#id_endereco, this.#id_pessoa
        ];

        return await banco.ExecutaComandoNonQuery(sql, valores);
    }

    async obter(id) {
        let sql = `select id_endereco, id_pessoa, cep, logradouro, numero,
                          complemento, bairro, cidade, uf, principal
                   from tb_endereco
                   where id_endereco = ?`;

        let rows = await banco.ExecutaComando(sql, [id]);

        if (rows.length > 0) {
            let r = rows[0];

            return new Endereco(
                r["id_endereco"], r["id_pessoa"], r["cep"], r["logradouro"], r["numero"],
                r["complemento"], r["bairro"], r["cidade"], r["uf"], r["principal"]
            );
        }

        return null;
    }

    async listarPorPessoa(id_pessoa) {
        let sql = `select id_endereco, id_pessoa, cep, logradouro, numero,
                          complemento, bairro, cidade, uf, principal
                   from tb_endereco
                   where id_pessoa = ?
                   order by principal desc, id_endereco`;

        let rows = await banco.ExecutaComando(sql, [id_pessoa]);
        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let r = rows[i];

            lista.push(new Endereco(
                r["id_endereco"], r["id_pessoa"], r["cep"], r["logradouro"], r["numero"],
                r["complemento"], r["bairro"], r["cidade"], r["uf"], r["principal"]
            ));
        }

        return lista;
    }
}

module.exports = Endereco;
