const Database = require("../db/database");

const banco = new Database();

// itens em promoção mostrados na loja e usados no pedido
class itens_promocao {

    #id_promocao;
    #id_lote;
    #id_produto;
    #itens_qntd;
    #itens_valor;

    get id_promocao() { return this.#id_promocao; }
    set id_promocao(v) { this.#id_promocao = v; }

    get id_lote() { return this.#id_lote; }
    set id_lote(v) { this.#id_lote = v; }

    get id_produto() { return this.#id_produto; }
    set id_produto(v) { this.#id_produto = v; }

    get itens_qntd() { return this.#itens_qntd; }
    set itens_qntd(v) { this.#itens_qntd = v; }

    get itens_valor() { return this.#itens_valor; }
    set itens_valor(v) { this.#itens_valor = v; }

    constructor(id_promocao, id_lote, id_produto, itens_qntd, itens_valor) {
        this.#id_promocao = id_promocao;
        this.#id_lote = id_lote;
        this.#id_produto = id_produto;
        this.#itens_qntd = itens_qntd;
        this.#itens_valor = itens_valor;
    }

    // vitrine: promoções ativas, no período e com estoque
    async listarpromoVitrine() {
        let sql = `SELECT p.id_promocao, p.percentual_desconto,
                          i.itens_qntd, i.itens_valor, i.id_lote,
                          l.quantidade_atual,
                          pr.id_produto, pr.nome, pr.descricao,
                          pr.preco, pr.prd_imagem,
                          c.nome AS categoria, m.nome AS marca
                     FROM tb_promocao p
                    INNER JOIN tb_item_promocao i ON i.id_promocao = p.id_promocao
                    INNER JOIN tb_produto pr ON pr.id_produto = i.id_produto
                    INNER JOIN tb_lote l ON l.id_lote = i.id_lote
                    INNER JOIN tb_categoria c ON c.id_categoria = pr.id_categoria
                    INNER JOIN tb_marca m ON m.id_marca = pr.id_marca
                    WHERE p.ativa = 'S'
                      AND CURDATE() BETWEEN p.data_inicio AND p.data_fim
                      AND i.itens_qntd > 0
                      AND l.quantidade_atual > 0
                    ORDER BY pr.nome`;

        let rows = await banco.ExecutaComando(sql);

        let lista = [];

        for (let i = 0; i < rows.length; i++) {
            let row = rows[i];

            let imagemBase64 = "";
            if (row["prd_imagem"] != null) {
                imagemBase64 = "data:image/png;base64," + row["prd_imagem"].toString("base64");
            }

            // cada produto pode ter um % diferente
            let preco = Number(row["preco"]);
            let valor = Number(row["itens_valor"]);
            let percentual = Number(row["percentual_desconto"]);
            if (preco > 0) {
                percentual = Math.round((1 - valor / preco) * 100);
            }

            lista.push({
                id_promocao: row["id_promocao"],
                id_lote: row["id_lote"],
                id_produto: row["id_produto"],
                nome: row["nome"],
                descricao: row["descricao"],
                preco: preco,
                itens_valor: valor,
                percentual_desconto: percentual,
                imagem: imagemBase64,
                qnt: Math.min(Number(row["itens_qntd"]), Number(row["quantidade_atual"])),
                categoria: row["categoria"],
                marca: row["marca"]
            });
        }

        return lista;
    }

    // item de uma promoção vigente (preço e estoque vêm do banco)
    async buscarItemPromo(id_promocao, id_produto, id_lote) {
        let sql = `SELECT p.id_promocao, i.id_lote, i.itens_valor,
                          LEAST(i.itens_qntd, l.quantidade_atual) AS disponivel
                     FROM tb_promocao p
                    INNER JOIN tb_item_promocao i ON i.id_promocao = p.id_promocao
                    INNER JOIN tb_lote l ON l.id_lote = i.id_lote
                    WHERE p.id_promocao = ?
                      AND i.id_produto = ?
                      AND p.ativa = 'S'
                      AND CURDATE() BETWEEN p.data_inicio AND p.data_fim
                      AND l.data_validade >= CURDATE()`;
        let valores = [id_promocao, id_produto];

        if (id_lote) {
            sql += " AND i.id_lote = ?";
            valores.push(id_lote);
        }

        sql += " ORDER BY l.data_validade ASC LIMIT 1";

        let rows = await banco.ExecutaComando(sql, valores);

        if (rows.length == 0) {
            return null;
        }

        return {
            id_promocao: rows[0]["id_promocao"],
            id_lote: rows[0]["id_lote"],
            valor: Number(rows[0]["itens_valor"]),
            disponivel: Number(rows[0]["disponivel"] || 0)
        };
    }

    // tira da promoção a quantidade vendida
    async baixarItensPromo(id_promocao, id_produto, quantidade, id_lote) {
        let sql = `UPDATE tb_item_promocao
                      SET itens_qntd = itens_qntd - ?
                    WHERE id_promocao = ? AND id_produto = ? AND id_lote = ?
                      AND itens_qntd >= ?`;

        let valores = [quantidade, id_promocao, id_produto, id_lote, quantidade];

        return await banco.ExecutaComandoNonQuery(sql, valores);
    }
}

module.exports = itens_promocao;
