const Database = require("../db/database");

const conexao = new Database();

// Cliente = pessoa física SEM matrícula
// Um cliente grava em 3 tabelas:
//   tb_pessoa          (e-mail, senha, telefone, ativo)
//   tb_pessoa_fisica   (nome, cpf, data de nascimento)
//   tb_endereco        (endereço principal)
class clientesModel {

    #id_pessoa;
    #nome;
    #cpf;
    #nascimento;
    #email;
    #senha;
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

    get nome() { return this.#nome; }
    set nome(v) { this.#nome = v; }

    get cpf() { return this.#cpf; }
    set cpf(v) { this.#cpf = v; }

    get nascimento() { return this.#nascimento; }
    set nascimento(v) { this.#nascimento = v; }

    get email() { return this.#email; }
    set email(v) { this.#email = v; }

    get senha() { return this.#senha; }
    set senha(v) { this.#senha = v; }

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

    constructor(id_pessoa, nome, cpf, nascimento, email, senha,
                telefone, ativo, id_endereco, cep, logradouro,
                numero, complemento, bairro, cidade, uf) {
        this.#id_pessoa = id_pessoa;
        this.#nome = nome;
        this.#cpf = cpf;
        this.#nascimento = nascimento;
        this.#email = email;
        this.#senha = senha;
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

    // Converte a data do banco para o formato AAAA-MM-DD
    // (é o formato que o input type="date" entende)
    static formatarData(data) {
        if (data == null) return "";

        let d = new Date(data);
        let mes = String(d.getMonth() + 1).padStart(2, "0");
        let dia = String(d.getDate()).padStart(2, "0");

        return d.getFullYear() + "-" + mes + "-" + dia;
    }

    // Monta o model a partir de uma linha do select
    static criarDaLinha(row) {
        return new clientesModel(
            row["id_pessoa"], row["nome"], row["cpf"],
            clientesModel.formatarData(row["data_nascimento"]),
            row["email"], "", row["telefone"], row["ativo"],
            row["id_endereco"], row["cep"], row["logradouro"],
            row["numero"], row["complemento"], row["bairro"],
            row["cidade"], row["uf"]
        );
    }

    // select usado no listar e no obter
    static sqlBase() {
        return `select p.id_pessoa, p.email, p.telefone, p.ativo,
                       pf.nome, pf.cpf, pf.data_nascimento,
                       e.id_endereco, e.cep, e.logradouro, e.numero,
                       e.complemento, e.bairro, e.cidade, e.uf
                  from tb_pessoa p
                 inner join tb_pessoa_fisica pf
                    on pf.id_pessoa = p.id_pessoa
                  left join tb_endereco e
                    on e.id_pessoa = p.id_pessoa
                   and e.principal = 'S'
                 where p.tipo_pessoa = 'PF'
                   and (pf.matricula is null or pf.matricula = '')`;
    }

    // Listar todos os clientes
    async listar() {

        let sql = clientesModel.sqlBase() + " order by pf.nome";

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(clientesModel.criarDaLinha(rows[i]));
        }

        return lista;
    }

    // Obter um cliente pelo id
    async obter(id) {

        let sql = clientesModel.sqlBase() + " and p.id_pessoa = ?";

        let rows = await conexao.ExecutaComando(sql, [id]);

        if (rows.length > 0) {
            return clientesModel.criarDaLinha(rows[0]);
        }

        return null;
    }

    // Cadastrar (id == 0) ou alterar (id > 0)
    // Usa transação: grava nas 3 tabelas ou não grava nada
    async gravar() {

        let cli = this;

        if (this.#id_pessoa == 0) {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa
                let r = await executar(
                    `insert into tb_pessoa
                        (email, senha, telefone, tipo_pessoa, ativo)
                     values (?, ?, ?, 'PF', ?)`,
                    [cli.email, cli.senha, cli.telefone, cli.ativo]
                );

                let idPessoa = r.insertId;

                // 2) tb_pessoa_fisica (cliente: sem matrícula)
                await executar(
                    `insert into tb_pessoa_fisica
                        (id_pessoa, nome, cpf, data_nascimento)
                     values (?, ?, ?, ?)`,
                    [idPessoa, cli.nome, cli.cpf, cli.nascimento]
                );

                // 3) tb_endereco (o 1º endereço é sempre o principal)
                await executar(
                    `insert into tb_endereco
                        (id_pessoa, cep, logradouro, numero,
                         complemento, bairro, cidade, uf, principal)
                     values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                    [idPessoa, cli.cep, cli.logradouro, cli.numero,
                     cli.complemento, cli.bairro, cli.cidade, cli.uf]
                );
            });

            return true;
        }
        else {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa (senha só muda se foi informada)
                if (cli.senha != "") {
                    await executar(
                        `update tb_pessoa
                            set email = ?, senha = ?,
                                telefone = ?, ativo = ?
                          where id_pessoa = ?`,
                        [cli.email, cli.senha, cli.telefone,
                         cli.ativo, cli.id_pessoa]
                    );
                }
                else {
                    await executar(
                        `update tb_pessoa
                            set email = ?, telefone = ?, ativo = ?
                          where id_pessoa = ?`,
                        [cli.email, cli.telefone, cli.ativo,
                         cli.id_pessoa]
                    );
                }

                // 2) tb_pessoa_fisica
                await executar(
                    `update tb_pessoa_fisica
                        set nome = ?, cpf = ?, data_nascimento = ?
                      where id_pessoa = ?`,
                    [cli.nome, cli.cpf, cli.nascimento, cli.id_pessoa]
                );

                // 3) tb_endereco principal
                //    - endereço em branco: não mexe no endereço
                //    - já tem endereço: altera
                //    - ainda não tem: cadastra
                if (cli.cep == null || cli.cep == "") {
                    // cliente sem endereço continua sem
                }
                else if (cli.id_endereco > 0) {
                    await executar(
                        `update tb_endereco
                            set cep = ?, logradouro = ?, numero = ?,
                                complemento = ?, bairro = ?,
                                cidade = ?, uf = ?
                          where id_endereco = ?`,
                        [cli.cep, cli.logradouro, cli.numero,
                         cli.complemento, cli.bairro, cli.cidade,
                         cli.uf, cli.id_endereco]
                    );
                }
                else {
                    await executar(
                        `insert into tb_endereco
                            (id_pessoa, cep, logradouro, numero,
                             complemento, bairro, cidade, uf, principal)
                         values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                        [cli.id_pessoa, cli.cep, cli.logradouro,
                         cli.numero, cli.complemento, cli.bairro,
                         cli.cidade, cli.uf]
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

    // Já existe outra pessoa com esse CPF?
    async existeCpf(cpf, idIgnorar) {

        let sql = `select id_pessoa from tb_pessoa_fisica
                    where cpf = ?
                      and id_pessoa <> ?`;

        let rows = await conexao.ExecutaComando(sql, [cpf, idIgnorar]);

        return rows.length > 0;
    }

    // Quantos pedidos e assinaturas o cliente tem (antes de excluir)
    async contarVinculos(id) {

        let sql = `select
                     (select count(*) from tb_pedido
                       where id_pessoa = ?) as pedidos,
                     (select count(*) from tb_assinatura
                       where id_pessoa = ?) as assinaturas`;

        let rows = await conexao.ExecutaComando(sql, [id, id]);

        return {
            pedidos: Number(rows[0]["pedidos"]),
            assinaturas: Number(rows[0]["assinaturas"])
        };
    }

    // Excluir cliente (endereços, pessoa física e pessoa)
    async excluir(id) {

        await conexao.ExecutaTransacao(async function (executar) {

            await executar(
                "delete from tb_endereco where id_pessoa = ?", [id]);

            await executar(
                "delete from tb_pessoa_fisica where id_pessoa = ?", [id]);

            await executar(
                "delete from tb_pessoa where id_pessoa = ?", [id]);
        });

        return true;
    }
}

module.exports = clientesModel;
