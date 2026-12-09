const Database = require("../db/database");

const conexao = new Database();

// Funcionário = pessoa física COM matrícula
// Um funcionário grava em 3 tabelas:
//   tb_pessoa          (e-mail, senha, telefone, ativo)
//   tb_pessoa_fisica   (nome, cpf, nascimento, matrícula,
//                       cargo, data de admissão)
//   tb_endereco        (endereço principal)
class funcionariosModel {

    #id_pessoa;
    #nome;
    #cpf;
    #nascimento;
    #email;
    #senha;
    #telefone;
    #ativo;
    #matricula;
    #cargo;
    #admissao;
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

    get matricula() { return this.#matricula; }
    set matricula(v) { this.#matricula = v; }

    get cargo() { return this.#cargo; }
    set cargo(v) { this.#cargo = v; }

    get admissao() { return this.#admissao; }
    set admissao(v) { this.#admissao = v; }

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
                telefone, ativo, matricula, cargo, admissao,
                id_endereco, cep, logradouro, numero, complemento,
                bairro, cidade, uf) {
        this.#id_pessoa = id_pessoa;
        this.#nome = nome;
        this.#cpf = cpf;
        this.#nascimento = nascimento;
        this.#email = email;
        this.#senha = senha;
        this.#telefone = telefone;
        this.#ativo = ativo;
        this.#matricula = matricula;
        this.#cargo = cargo;
        this.#admissao = admissao;
        this.#id_endereco = id_endereco;
        this.#cep = cep;
        this.#logradouro = logradouro;
        this.#numero = numero;
        this.#complemento = complemento;
        this.#bairro = bairro;
        this.#cidade = cidade;
        this.#uf = uf;
    }

    // Cargos aceitos pelo sistema
    static listarCargos() {
        return ["Gerente", "Atendente", "Estoquista",
                "Caixa", "Entregador"];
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
        return new funcionariosModel(
            row["id_pessoa"], row["nome"], row["cpf"],
            funcionariosModel.formatarData(row["data_nascimento"]),
            row["email"], "", row["telefone"], row["ativo"],
            row["matricula"], row["cargo"],
            funcionariosModel.formatarData(row["data_admissao"]),
            row["id_endereco"], row["cep"], row["logradouro"],
            row["numero"], row["complemento"], row["bairro"],
            row["cidade"], row["uf"]
        );
    }

    // select usado no listar e no obter
    static sqlBase() {
        return `select p.id_pessoa, p.email, p.telefone, p.ativo,
                       pf.nome, pf.cpf, pf.data_nascimento,
                       pf.matricula, pf.cargo, pf.data_admissao,
                       e.id_endereco, e.cep, e.logradouro, e.numero,
                       e.complemento, e.bairro, e.cidade, e.uf
                  from tb_pessoa p
                 inner join tb_pessoa_fisica pf
                    on pf.id_pessoa = p.id_pessoa
                  left join tb_endereco e
                    on e.id_pessoa = p.id_pessoa
                   and e.principal = 'S'
                 where p.tipo_pessoa = 'PF'
                   and pf.matricula is not null
                   and pf.matricula <> ''`;
    }

    // Listar todos os funcionários
    async listar() {

        let sql = funcionariosModel.sqlBase() + " order by pf.nome";

        let rows = await conexao.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            lista.push(funcionariosModel.criarDaLinha(rows[i]));
        }

        return lista;
    }

    // Obter um funcionário pelo id
    async obter(id) {

        let sql = funcionariosModel.sqlBase() + " and p.id_pessoa = ?";

        let rows = await conexao.ExecutaComando(sql, [id]);

        if (rows.length > 0) {
            return funcionariosModel.criarDaLinha(rows[0]);
        }

        return null;
    }

    // Cadastrar (id == 0) ou alterar (id > 0)
    // Usa transação: grava nas 3 tabelas ou não grava nada
    async gravar() {

        let fun = this;

        if (this.#id_pessoa == 0) {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa
                let r = await executar(
                    `insert into tb_pessoa
                        (email, senha, telefone, tipo_pessoa, ativo)
                     values (?, ?, ?, 'PF', ?)`,
                    [fun.email, fun.senha, fun.telefone, fun.ativo]
                );

                let idPessoa = r.insertId;

                // 2) tb_pessoa_fisica (funcionário: com matrícula)
                await executar(
                    `insert into tb_pessoa_fisica
                        (id_pessoa, nome, cpf, data_nascimento,
                         matricula, cargo, data_admissao)
                     values (?, ?, ?, ?, ?, ?, ?)`,
                    [idPessoa, fun.nome, fun.cpf, fun.nascimento,
                     fun.matricula, fun.cargo, fun.admissao]
                );

                // 3) tb_endereco (o 1º endereço é sempre o principal)
                await executar(
                    `insert into tb_endereco
                        (id_pessoa, cep, logradouro, numero,
                         complemento, bairro, cidade, uf, principal)
                     values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                    [idPessoa, fun.cep, fun.logradouro, fun.numero,
                     fun.complemento, fun.bairro, fun.cidade, fun.uf]
                );
            });

            return true;
        }
        else {

            await conexao.ExecutaTransacao(async function (executar) {

                // 1) tb_pessoa (senha só muda se foi informada)
                if (fun.senha != "") {
                    await executar(
                        `update tb_pessoa
                            set email = ?, senha = ?,
                                telefone = ?, ativo = ?
                          where id_pessoa = ?`,
                        [fun.email, fun.senha, fun.telefone,
                         fun.ativo, fun.id_pessoa]
                    );
                }
                else {
                    await executar(
                        `update tb_pessoa
                            set email = ?, telefone = ?, ativo = ?
                          where id_pessoa = ?`,
                        [fun.email, fun.telefone, fun.ativo,
                         fun.id_pessoa]
                    );
                }

                // 2) tb_pessoa_fisica
                await executar(
                    `update tb_pessoa_fisica
                        set nome = ?, cpf = ?, data_nascimento = ?,
                            matricula = ?, cargo = ?, data_admissao = ?
                      where id_pessoa = ?`,
                    [fun.nome, fun.cpf, fun.nascimento, fun.matricula,
                     fun.cargo, fun.admissao, fun.id_pessoa]
                );

                // 3) tb_endereco principal
                //    - endereço em branco: não mexe no endereço
                //    - já tem endereço: altera
                //    - ainda não tem: cadastra
                if (fun.cep == null || fun.cep == "") {
                    // funcionário sem endereço continua sem
                }
                else if (fun.id_endereco > 0) {
                    await executar(
                        `update tb_endereco
                            set cep = ?, logradouro = ?, numero = ?,
                                complemento = ?, bairro = ?,
                                cidade = ?, uf = ?
                          where id_endereco = ?`,
                        [fun.cep, fun.logradouro, fun.numero,
                         fun.complemento, fun.bairro, fun.cidade,
                         fun.uf, fun.id_endereco]
                    );
                }
                else {
                    await executar(
                        `insert into tb_endereco
                            (id_pessoa, cep, logradouro, numero,
                             complemento, bairro, cidade, uf, principal)
                         values (?, ?, ?, ?, ?, ?, ?, ?, 'S')`,
                        [fun.id_pessoa, fun.cep, fun.logradouro,
                         fun.numero, fun.complemento, fun.bairro,
                         fun.cidade, fun.uf]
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

    // Já existe outro funcionário com essa matrícula?
    async existeMatricula(matricula, idIgnorar) {

        let sql = `select id_pessoa from tb_pessoa_fisica
                    where lower(matricula) = lower(?)
                      and id_pessoa <> ?`;

        let rows = await conexao.ExecutaComando(sql,
            [matricula, idIgnorar]);

        return rows.length > 0;
    }

    // O que está ligado ao funcionário (antes de excluir)
    async contarVinculos(id) {

        let sql = `select
                     (select count(*) from tb_compra
                       where id_funcionario = ?) as compras,
                     (select count(*) from tb_descarte
                       where id_funcionario = ?) as descartes,
                     (select count(*) from tb_pedido
                       where id_pessoa = ?) as pedidos,
                     (select count(*) from tb_assinatura
                       where id_pessoa = ?) as assinaturas`;

        let rows = await conexao.ExecutaComando(sql, [id, id, id, id]);

        return {
            compras: Number(rows[0]["compras"]),
            descartes: Number(rows[0]["descartes"]),
            pedidos: Number(rows[0]["pedidos"]),
            assinaturas: Number(rows[0]["assinaturas"])
        };
    }

    // Excluir funcionário (endereços, pessoa física e pessoa)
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

module.exports = funcionariosModel;
