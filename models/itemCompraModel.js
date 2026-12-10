// Item de uma compra: cada item tem o seu LOTE (tb_item_compra + tb_lote)
class ItemCompraModel {

    #id_produto;
    #nome_produto;
    #id_lote;
    #numero_lote;
    #data_validade;
    #quantidade;
    #custo_unitario;
    #preco_venda;

    constructor(id_produto, nome_produto, id_lote,
        numero_lote, data_validade,
        quantidade, custo_unitario) {
        this.#id_produto = id_produto;
        this.#nome_produto = nome_produto;
        this.#id_lote = id_lote;
        this.#numero_lote = numero_lote;
        this.#data_validade = data_validade;
        this.#quantidade = quantidade;
        this.#custo_unitario = custo_unitario;
        this.#preco_venda = 0;
    }

    get id_produto() { return this.#id_produto; }
    set id_produto(v) { this.#id_produto = v; }

    get nome_produto() { return this.#nome_produto; }
    set nome_produto(v) { this.#nome_produto = v; }

    get id_lote() { return this.#id_lote; }
    set id_lote(v) { this.#id_lote = v; }

    get numero_lote() { return this.#numero_lote; }
    set numero_lote(v) { this.#numero_lote = v; }

    get data_validade() { return this.#data_validade; }
    set data_validade(v) { this.#data_validade = v; }

    get quantidade() { return this.#quantidade; }
    set quantidade(v) { this.#quantidade = v; }

    get custo_unitario() { return this.#custo_unitario; }
    set custo_unitario(v) { this.#custo_unitario = v; }

    // preço de venda (informado no Registrar lote)
    get preco_venda() { return this.#preco_venda; }
    set preco_venda(v) { this.#preco_venda = v; }

    // quantidade x custo unitário
    subtotal() {
        let valor = this.#quantidade * this.#custo_unitario;
        return Math.round(valor * 100) / 100;
    }

    // Usado quando o item é enviado como JSON (campos privados # não aparecem sozinhos)
    toJSON() {
        return {
            id_produto: this.#id_produto,
            nome_produto: this.#nome_produto,
            id_lote: this.#id_lote,
            numero_lote: this.#numero_lote,
            data_validade: this.#data_validade,
            quantidade: this.#quantidade,
            custo_unitario: this.#custo_unitario,
            preco_venda: this.#preco_venda,
            subtotal: this.subtotal()
        };
    }
}

module.exports = ItemCompraModel;
