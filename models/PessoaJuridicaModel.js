const Database = require("../db/database");

const conexao = new Database();

// Fornecedor = pessoa jurídica (PJ)
// Um fornecedor grava em 3 tabelas:
//   tb_pessoa           (e-mail, telefone, ativo)
//   tb_pessoa_juridica  (razão social, nome fantasia, cnpj)
//   tb_endereco         (endereço principal)
// O fornecedor não faz login: a senha é gravada vazia.
class PessoaJuridicaModel {

    #id_pessoa;
    #razao_social;
    #nome_fantasia;
    #cnpj;
    #email;
    #telefone;
    #ativo;
    #id_endereco;
    #cep;
    #logradouro;
    #numero;
    #complemento;
    #bairro;
    #cidade;
    #uf;

    get id_pessoa() { return this.#id_pessoa; }
    set id_pessoa(v) { this.#id_pessoa = v; }

    get razao_social() { return this.#razao_social; }
    set razao_social(v) { this.#razao_social = v; }

    get nome_fantasia() { return this.#nome_fantasia; }
    set nome_fantasia(v) { this.#nome_fantasia = v; }

    get cnpj() { return this.#cnpj; }
    set cnpj(v) { this.#cnpj = v; }

    get email() { return this.#email; }
    set email(v) { this.#email = v; }

    get telefone() { return this.#telefone; }
    set telefone(v) { this.#telefone = v; }

    get ativo() { return this.#ativo; }
    set ativo(v) { this.#ativo = v; }

    get id_endereco() { return this.#id_endereco; }
    set id_endereco(v) { this.#id_endereco = v; }

    get cep() { return this.#cep; }
    set cep(v) { this.#cep = v; }

    get logradouro() { return this.#logradouro; }
    set logradouro(v) { this.#logradouro = v; }

    get numero() { return this.#numero; }
    set numero(v) { this.#numero = v; }

    get complemento() { return this.#complemento; }
    set complemento(v) { this.#complemento = v; }

    get bairro() { return this.#bairro; }
    set bairro(v) { this.#bairro = v; }

    get cidade() { return this.#cidade; }
    set cidade(v) { this.#cidade = v; }

    get uf() { return this.#uf; }
    set uf(v) { this.#uf = v; }

    constructor(id_pessoa, razao_social, nome_fantasia, cnpj, email,
                telefone, ativo, id_endereco, cep, logradouro,
                numero, complemento, bairro, cidade, uf) {
        this.#id_pessoa = id_pessoa;
        this.#razao_social = razao_social;
        this.#nome_fantasia = nome_fantasia;
        this.#cnpj = cnpj;
        this.#email = email;
        this.#telefone = telefone;
        this.#ativo = ativo;
        this.#id_endereco = id_endereco;
        this.#cep = cep;
        this.#logradouro = logradouro;
        this.#numero = numero;
        this.#complemento = complemento;
        this.#bairro = bairro;
        this.#cidade = cidade;
        this.#uf = uf;
    }

    // Data de hoje no formato AAAA-MM-DD
    // (é o formato que o input type="date" entende)
    static dataHoje() {
        let d = new Date();
        let mes = String(d.getMonth() + 1).padStart(2, "0");
        let dia = String(d.getDate()).padStart(2, "0");

        return d.getFullYear() + "-" + mes + "-" + dia;
    }

    // Monta o model a partir de uma linha do select
    static criarDaLinha(row) {
        return new PessoaJuridicaModel(
            row["id_pessoa"], row["razao_social"], row["nome_fantasia"],
            row["cnpj"], row["email"], row["telefone"], row["ativo"],
            row["id_endereco"], row["cep"], row["logradouro"],
            row["numero"], row["complemento"], row["bairro"],
            row["cidade"], row["uf"]
        );
    }

    // select usado no listar e no obter
    static sqlBase() {
        return `select p.id_pessoa, p.email, p.telefone, p.ativo,
                       pj.razao_social, pj.nome_fantasia, pj.cnpj,
                       e.id_endereco, e.cep, e.logradouro, e.numero,
                       e.complemento, e.bairro, e.cidade, e.uf
                  from tb_pessoa p
                 inner join tb_pessoa_juridica pj
                    on pj.id_pessoa = p.id_pessoa
                  left join tb_endereco e
                    on e.id_pessoa = p.id_pessoa
                   and e.principal = 'S'
                 where p.tipo_pessoa = 'PJ'`;
    }

    // Listar todos os fornecedores
    async listar() {

        let sql = PessoaJuridicaModel.sqlBase() +
            " order by pj.razao_social";

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(PessoaJuridicaModel.criarDaLinha(rows[i]));
        }

        return lista;
    }

    // Obter um fornecedor pelo id
    async obter(id) {

        let sql = PessoaJuridicaModel.sqlBase() + " and p.id_pessoa = ?";

        let rows = await conexao.ExecutaComando(sql, [id]);

        if (rows.length > 0) {
            return PessoaJuridicaModel.criarDaLinha(rows[0]);
        }

        return null;
    }

    // Cadastrar (id == 0) ou alterar (id > 0)
    // Usa transação: grava nas 3 tabelas ou não grava nada
    async gravar() {

        let forn = this;

        if (this.#id_pessoa == 0) {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa (fornecedor não faz login: senha vazia)
                let r = await executar(
                    `insert into tb_pessoa
                        (email, senha, telefone, tipo_pessoa, ativo)
                     values (?, '', ?, 'PJ', ?)`,
                    [forn.email, forn.telefone, forn.ativo]
                );

                let idPessoa = r.insertId;

                // 2) tb_pessoa_juridica
                await executar(
                    `insert into tb_pessoa_juridica
                        (id_pessoa, razao_social, nome_fantasia, cnpj)
                     values (?, ?, ?, ?)`,
                    [idPessoa, forn.razao_social, forn.nome_fantasia,
                     forn.cnpj]
                );

                // 3) tb_endereco (o 1º endereço é sempre o principal)
                await executar(
                    `insert into tb_endereco
                        (id_pessoa, cep, logradouro, numero,
                         complemento, bairro, cidade, uf, principal)
                     values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                    [idPessoa, forn.cep, forn.logradouro, forn.numero,
                     forn.complemento, forn.bairro, forn.cidade, forn.uf]
                );
            });

            return true;
        }
        else {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa
                await executar(
                    `update tb_pessoa
                        set email = ?, telefone = ?, ativo = ?
                      where id_pessoa = ?`,
                    [forn.email, forn.telefone, forn.ativo,
                     forn.id_pessoa]
                );

                // 2) tb_pessoa_juridica
                await executar(
                    `update tb_pessoa_juridica
                        set razao_social = ?, nome_fantasia = ?, cnpj = ?
                      where id_pessoa = ?`,
                    [forn.razao_social, forn.nome_fantasia, forn.cnpj,
                     forn.id_pessoa]
                );

                // 3) tb_endereco principal
                //    - endereço em branco: não mexe no endereço
                //    - já tem endereço: altera
                //    - ainda não tem: cadastra
                if (forn.cep == null || forn.cep == "") {
                    // fornecedor sem endereço continua sem
                }
                else if (forn.id_endereco > 0) {
                    await executar(
                        `update tb_endereco
                            set cep = ?, logradouro = ?, numero = ?,
                                complemento = ?, bairro = ?,
                                cidade = ?, uf = ?
                          where id_endereco = ?`,
                        [forn.cep, forn.logradouro, forn.numero,
                         forn.complemento, forn.bairro, forn.cidade,
                         forn.uf, forn.id_endereco]
                    );
                }
                else {
                    await executar(
                        `insert into tb_endereco
                            (id_pessoa, cep, logradouro, numero,
                             complemento, bairro, cidade, uf, principal)
                         values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                        [forn.id_pessoa, forn.cep, forn.logradouro,
                         forn.numero, forn.complemento, forn.bairro,
                         forn.cidade, forn.uf]
                    );
                }
            });

            return true;
        }
    }

    // Já existe outra pessoa com esse e-mail?
    async existeEmail(email, idIgnorar) {

        let sql = `select id_pessoa from tb_pessoa
                    where lower(email) = lower(?)
                      and id_pessoa <> ?`;

        let rows = await conexao.ExecutaComando(sql, [email, idIgnorar]);

        return rows.length > 0;
    }

    // Já existe outro fornecedor com esse CNPJ?
    async existeCnpj(cnpj, idIgnorar) {

        let sql = `select id_pessoa from tb_pessoa_juridica
                    where cnpj = ?
                      and id_pessoa <> ?`;

        let rows = await conexao.ExecutaComando(sql, [cnpj, idIgnorar]);

        return rows.length > 0;
    }

    // Quantas compras foram feitas desse fornecedor (antes de excluir)
    async contarCompras(id) {

        let sql = `select count(*) as total from tb_compra
                    where id_pessoa = ?`;

        let rows = await conexao.ExecutaComando(sql, [id]);

        return Number(rows[0]["total"]);
    }

    // Excluir fornecedor (endereços, pessoa jurídica e pessoa)
    async excluir(id) {

        await conexao.ExecutaTransacao(async function (executar) {

            await executar(
                "delete from tb_endereco where id_pessoa = ?", [id]);

            await executar(
                "delete from tb_pessoa_juridica where id_pessoa = ?",
                [id]);

            await executar(
                "delete from tb_pessoa where id_pessoa = ?", [id]);
        });

        return true;
    }
}

module.exports = PessoaJuridicaModel;
