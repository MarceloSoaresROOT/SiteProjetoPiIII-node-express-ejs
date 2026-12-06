// Item de uma compra: cada item gera um LOTE novo
// (tb_item_compra + tb_lote)
//
// ATENÇÃO: na tb_item_compra, itens_valor guarda o
// CUSTO UNITÁRIO pago ao fornecedor.
// (diferente da tb_item_pedido, onde itens_valor é
//  o total da linha e o unitário fica em
//  item_valorUnitario)
class ItemCompraModel {

    #id_produto;
    #nome_produto;
    #id_lote;
    #numero_lote;
    #data_validade;
    #quantidade;
    #custo_unitario;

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

    // quantidade x custo unitário
    subtotal() {
        let valor = this.#quantidade * this.#custo_unitario;
        return Math.round(valor * 100) / 100;
    }

    // Usado quando o item é enviado como JSON
    // (campos privados # não aparecem sozinhos)
    toJSON() {
        return {
            id_produto: this.#id_produto,
            nome_produto: this.#nome_produto,
            id_lote: this.#id_lote,
            numero_lote: this.#numero_lote,
            data_validade: this.#data_validade,
            quantidade: this.#quantidade,
            custo_unitario: this.#custo_unitario,
            subtotal: this.subtotal()
        };
    }
}

module.exports = ItemCompraModel;
