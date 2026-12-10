const Database = require("../db/database");

const conexao = new Database();

// Cliente: pessoa física sem matrícula ou pessoa jurídica com tipo_cadastro CLIENTE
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
    #tipo;
    #razao_social;
    #nome_fantasia;
    #cnpj;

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

    // PF ou PJ
    get tipo() { return this.#tipo; }
    set tipo(v) { this.#tipo = v; }

    get razao_social() { return this.#razao_social; }
    set razao_social(v) { this.#razao_social = v; }

    get nome_fantasia() { return this.#nome_fantasia; }
    set nome_fantasia(v) { this.#nome_fantasia = v; }

    get cnpj() { return this.#cnpj; }
    set cnpj(v) { this.#cnpj = v; }

    // CPF (PF) ou CNPJ (PJ), para mostrar na tabela
    get documento() {
        return this.#tipo == "PJ" ? this.#cnpj : this.#cpf;
    }

    constructor(id_pessoa, nome, cpf, nascimento, email, senha,
        telefone, ativo, id_endereco, cep, logradouro,
        numero, complemento, bairro, cidade, uf,
        tipo = "PF", razao_social = "", nome_fantasia = "",
        cnpj = "") {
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
        this.#tipo = tipo;
        this.#razao_social = razao_social;
        this.#nome_fantasia = nome_fantasia;
        this.#cnpj = cnpj;
    }

    // Converte a data do banco para o formato AAAA-MM-DD
    static formatarData(data) {
        if (data == null) return "";

        let d = new Date(data);
        let mes = String(d.getMonth() + 1).padStart(2, "0");
        let dia = String(d.getDate()).padStart(2, "0");

        return d.getFullYear() + "-" + mes + "-" + dia;
    }

    // Monta o model a partir de uma linha do select
    static criarDaLinha(row) {
        let tipo = row["tipo_pessoa"];
        let nome = row["nome"];

        if (tipo == "PJ") {
            nome = row["nome_fantasia"] || row["razao_social"];
        }

        return new clientesModel(
            row["id_pessoa"], nome, row["cpf"] || "",
            clientesModel.formatarData(row["data_nascimento"]),
            row["email"], "", row["telefone"], row["ativo"],
            row["id_endereco"], row["cep"], row["logradouro"],
            row["numero"], row["complemento"], row["bairro"],
            row["cidade"], row["uf"],
            tipo, row["razao_social"] || "",
            row["nome_fantasia"] || "", row["cnpj"] || ""
        );
    }

    // select usado no listar e no obter (PF e PJ juntos)
    static sqlBase() {
        return `select p.id_pessoa, p.email, p.telefone, p.ativo,
                       p.tipo_pessoa,
                       pf.nome, pf.cpf, pf.data_nascimento,
                       pj.razao_social, pj.nome_fantasia, pj.cnpj,
                       e.id_endereco, e.cep, e.logradouro, e.numero,
                       e.complemento, e.bairro, e.cidade, e.uf
                  from tb_pessoa p
                  left join tb_pessoa_fisica pf
                    on pf.id_pessoa = p.id_pessoa
                  left join tb_pessoa_juridica pj
                    on pj.id_pessoa = p.id_pessoa
                  left join tb_endereco e
                    on e.id_pessoa = p.id_pessoa
                   and e.principal = 'S'
                 where ((p.tipo_pessoa = 'PF'
                         and pf.id_pessoa is not null
                         and (pf.matricula is null or pf.matricula = ''))
                     or (p.tipo_pessoa = 'PJ'
                         and pj.tipo_cadastro = 'CLIENTE'))`;
    }

    // Listar todos os clientes
    async listar() {

        let sql = clientesModel.sqlBase() +
            " order by coalesce(pf.nome, pj.nome_fantasia, pj.razao_social)";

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

    // Busca o cliente (PF ou PJ) pelo e-mail
    async obterPorEmail(email) {

        let sql = clientesModel.sqlBase() +
            " and lower(p.email) = lower(?)";

        let rows = await conexao.ExecutaComando(sql, [email]);

        if (rows.length > 0) {
            return clientesModel.criarDaLinha(rows[0]);
        }

        return null;
    }

    // Login do cliente na loja (PF ou PJ, só ativo)
    async autenticar(email, senha) {

        let sql = clientesModel.sqlBase() +
            ` and lower(p.email) = lower(?)
              and p.senha = ?
              and p.ativo = 'S'`;

        let rows = await conexao.ExecutaComando(sql, [email, senha]);

        if (rows.length > 0) {
            return clientesModel.criarDaLinha(rows[0]);
        }

        return null;
    }

    // O que fica guardado na sessão do cliente
    paraSessao() {
        return {
            id_pessoa: this.#id_pessoa,
            nome: this.#nome,
            email: this.#email,
            tipo: this.#tipo
        };
    }

    // Cadastrar (id == 0) ou alterar (id > 0)
    async gravar() {

        let cli = this;

        if (this.#id_pessoa == 0) {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa
                let r = await executar(
                    `insert into tb_pessoa
                        (email, senha, telefone, tipo_pessoa, ativo)
                     values (?, ?, ?, ?, ?)`,
                    [cli.email, cli.senha, cli.telefone, cli.tipo,
                    cli.ativo]
                );

                let idPessoa = r.insertId;

                // 2) PF: tb_pessoa_fisica / PJ: tb_pessoa_juridica
                if (cli.tipo == "PJ") {
                    await executar(
                        `insert into tb_pessoa_juridica
                            (id_pessoa, razao_social, nome_fantasia,
                             cnpj, tipo_cadastro)
                         values (?, ?, ?, ?, 'CLIENTE')`,
                        [idPessoa, cli.razao_social,
                            cli.nome_fantasia || null, cli.cnpj]
                    );
                }
                else {
                    await executar(
                        `insert into tb_pessoa_fisica
                            (id_pessoa, nome, cpf, data_nascimento)
                         values (?, ?, ?, ?)`,
                        [idPessoa, cli.nome, cli.cpf, cli.nascimento]
                    );
                }

                // 3) tb_endereco
                if (cli.cep != null && cli.cep != "") {
                    await executar(
                        `insert into tb_endereco
                            (id_pessoa, cep, logradouro, numero,
                             complemento, bairro, cidade, uf, principal)
                         values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                        [idPessoa, cli.cep, cli.logradouro, cli.numero,
                            cli.complemento, cli.bairro, cli.cidade, cli.uf]
                    );
                }

                cli.id_pessoa = idPessoa;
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
                    [cli.email, cli.telefone, cli.ativo,
                    cli.id_pessoa]
                );

                // 2) tb_pessoa_fisica ou tb_pessoa_juridica
                if (cli.tipo == "PJ") {
                    await executar(
                        `update tb_pessoa_juridica
                            set razao_social = ?, nome_fantasia = ?,
                                cnpj = ?
                          where id_pessoa = ?`,
                        [cli.razao_social, cli.nome_fantasia || null,
                        cli.cnpj, cli.id_pessoa]
                    );
                }
                else {
                    await executar(
                        `update tb_pessoa_fisica
                            set nome = ?, cpf = ?, data_nascimento = ?
                          where id_pessoa = ?`,
                        [cli.nome, cli.cpf, cli.nascimento,
                        cli.id_pessoa]
                    );
                }

                // 3) tb_endereco principal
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

    // Só o próprio cliente troca a senha (tela "Meu perfil")
    async alterarSenha(id_pessoa, senhaAtual, senhaNova) {

        let sql = `update tb_pessoa
                      set senha = ?
                    where id_pessoa = ?
                      and senha = ?`;

        return await conexao.ExecutaComandoNonQuery(
            sql, [senhaNova, id_pessoa, senhaAtual]);
    }

    // Já existe outra pessoa com esse e-mail?
    async existeEmail(email, idIgnorar) {

        let sql = `select id_pessoa from tb_pessoa
                    where lower(email) = lower(?)
                      and id_pessoa <> ?`;

        let rows = await conexao.ExecutaComando(sql, [email, idIgnorar]);

        return rows.length > 0;
    }

    // Já existe outra pessoa jurídica com esse CNPJ? (vale para fornecedor e cliente)
    async existeCnpj(cnpj, idIgnorar) {

        let sql = `select id_pessoa from tb_pessoa_juridica
                    where cnpj = ?
                      and id_pessoa <> ?`;

        let rows = await conexao.ExecutaComando(sql, [cnpj, idIgnorar]);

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

    // Excluir cliente (endereços, pessoa física/jurídica e pessoa)
    async excluir(id) {

        await conexao.ExecutaTransacao(async function (executar) {

            await executar(
                "delete from tb_endereco where id_pessoa = ?", [id]);

            await executar(
                "delete from tb_pessoa_fisica where id_pessoa = ?", [id]);

            await executar(
                "delete from tb_pessoa_juridica where id_pessoa = ?", [id]);

            await executar(
                "delete from tb_pessoa where id_pessoa = ?", [id]);
        });

        return true;
    }
}

module.exports = clientesModel;
