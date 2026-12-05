// Item de uma promoção = um LOTE em promoção
// (tb_item_promocao)
// itens_valor = PREÇO PROMOCIONAL UNITÁRIO
//               (calculado pelo % ou digitado à mão)
class ItemPromocaoModel {

    #id_lote;
    #id_produto;
    #nome_produto;
    #numero_lote;
    #data_validade;
    #quantidade;
    #preco_normal;
    #preco_promocional;

    constructor(id_lote, id_produto, nome_produto,
                numero_lote, data_validade, quantidade,
                preco_normal, preco_promocional) {
        this.#id_lote = id_lote;
        this.#id_produto = id_produto;
        this.#nome_produto = nome_produto;
        this.#numero_lote = numero_lote;
        this.#data_validade = data_validade;
        this.#quantidade = quantidade;
        this.#preco_normal = preco_normal;
        this.#preco_promocional = preco_promocional;
    }

    get id_lote() { return this.#id_lote; }
    set id_lote(v) { this.#id_lote = v; }

    get id_produto() { return this.#id_produto; }
    set id_produto(v) { this.#id_produto = v; }

    get nome_produto() { return this.#nome_produto; }
    set nome_produto(v) { this.#nome_produto = v; }

    get numero_lote() { return this.#numero_lote; }
    set numero_lote(v) { this.#numero_lote = v; }

    get data_validade() { return this.#data_validade; }
    set data_validade(v) { this.#data_validade = v; }

    get quantidade() { return this.#quantidade; }
    set quantidade(v) { this.#quantidade = v; }

    get preco_normal() { return this.#preco_normal; }
    set preco_normal(v) { this.#preco_normal = v; }

    get preco_promocional() {
        return this.#preco_promocional;
    }
    set preco_promocional(v) {
        this.#preco_promocional = v;
    }

    // % de desconto real deste item
    // (muda quando o preço foi digitado à mão)
    descontoReal() {
        if (!(this.#preco_normal > 0)) {
            return 0;
        }
        let d = (1 - this.#preco_promocional
                     / this.#preco_normal) * 100;
        return Math.round(d * 10) / 10;
    }

    toJSON() {
        return {
            id_lote: this.#id_lote,
            id_produto: this.#id_produto,
            nome_produto: this.#nome_produto,
            numero_lote: this.#numero_lote,
            data_validade: this.#data_validade,
            quantidade: this.#quantidade,
            preco_normal: this.#preco_normal,
            preco_promocional: this.#preco_promocional,
            desconto_real: this.descontoReal()
        };
    }
}

module.exports = ItemPromocaoModel;
