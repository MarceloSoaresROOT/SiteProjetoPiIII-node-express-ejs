const Database = require("../db/database");

const conexao = new Database();

class categoriaModel {

    #id_categoria;
    #nome;
    #descricao;
    #total_produtos;

    get id_categoria() { return this.#id_categoria; }
    set id_categoria(categoriaId) { this.#id_categoria = categoriaId; }

    get nome() { return this.#nome; }
    set nome(categoriaNome) { this.#nome = categoriaNome; }

    get descricao() { return this.#descricao; }
    set descricao(categoriaDescricao) {
        this.#descricao = categoriaDescricao;
    }

    get total_produtos() { return this.#total_produtos; }
    set total_produtos(total) { this.#total_produtos = total; }

    constructor(id_categoria, nome, descricao, total_produtos) {
        this.#id_categoria = id_categoria;
        this.#nome = nome;
        this.#descricao = descricao;
        this.#total_produtos = total_produtos;
    }

    // Listar categorias (também usado nas telas de produto)
    // Já traz quantos produtos usam cada categoria
    async listarCategorias() {

        let sql = `select c.id_categoria, c.nome, c.descricao,
                          count(p.id_produto) as total_produtos
                     from tb_categoria c
                     left join tb_produto p
                       on p.id_categoria = c.id_categoria
                    group by c.id_categoria, c.nome, c.descricao
                    order by c.nome`;

        var rows = await conexao.ExecutaComando(sql);

        let listaRetorno = [];

        if (rows.length > 0) {
            for (let i = 0; i < rows.length; i++) {
                var row = rows[i];
                listaRetorno.push(new categoriaModel(
                    row['id_categoria'],
                    row['nome'],
                    row['descricao'],
                    Number(row['total_produtos'])
                ));
            }
        }

        return listaRetorno;
    }

    // Obter uma categoria pelo id
    async obter(id) {

        let sql = "select * from tb_categoria where id_categoria = ?";

        let valores = [id];

        let rows = await conexao.ExecutaComando(sql, valores);

        if (rows.length > 0) {
            let row = rows[0];
            return new categoriaModel(
                row['id_categoria'],
                row['nome'],
                row['descricao'],
                0
            );
        }

        return null;
    }

    // Cadastrar (id == 0) ou alterar (id > 0)
    async gravar() {

        if (this.#id_categoria == 0) {
            let sql = `insert into tb_categoria (nome, descricao)
                       values (?, ?)`;

            let valores = [this.#nome, this.#descricao];

            let result = await conexao.ExecutaComandoNonQuery(sql, valores);

            return result;
        }
        else {
            let sql = `update tb_categoria
                          set nome = ?, descricao = ?
                        where id_categoria = ?`;

            let valores = [this.#nome, this.#descricao, this.#id_categoria];

            let result = await conexao.ExecutaComandoNonQuery(sql, valores);

            return result;
        }
    }

    // Verifica se já existe outra categoria com o mesmo nome
    // (no alterar, ignora a própria categoria)
    async existeNome(nome, idIgnorar) {

        let sql = `select id_categoria from tb_categoria
                    where lower(nome) = lower(?)
                      and id_categoria <> ?`;

        let valores = [nome, idIgnorar];

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.length > 0;
    }

    // Quantos produtos usam a categoria (antes de excluir)
    async contarProdutos(id) {

        let sql = `select count(*) as total from tb_produto
                    where id_categoria = ?`;

        let valores = [id];

        let rows = await conexao.ExecutaComando(sql, valores);

        return Number(rows[0]['total']);
    }

    // Excluir categoria
    async excluir(id) {

        let sql = "delete from tb_categoria where id_categoria = ?";

        let valores = [id];

        let result = await conexao.ExecutaComandoNonQuery(sql, valores);

        return result;
    }
}

module.exports = categoriaModel;
