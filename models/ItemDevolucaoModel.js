// Item de uma devolução = quanto voltou de UM lote (tb_item_devolucao)
class ItemDevolucaoModel {

    #id_produto;
    #id_lote;
    #nome_produto;
    #numero_lote;
    #quantidade;
    #motivo;
    #observacao;

    constructor(id_produto, id_lote, nome_produto,
        numero_lote, quantidade, motivo, observacao) {
        this.#id_produto = id_produto;
        this.#id_lote = id_lote;
        this.#nome_produto = nome_produto;
        this.#numero_lote = numero_lote;
        this.#quantidade = quantidade;
        this.#motivo = motivo;
        this.#observacao = observacao;
    }

    // Devolução = desistência da compra
    static MOTIVO = "Desistência da compra";

    get id_produto() { return this.#id_produto; }
    set id_produto(v) { this.#id_produto = v; }

    get id_lote() { return this.#id_lote; }
    set id_lote(v) { this.#id_lote = v; }

    get nome_produto() { return this.#nome_produto; }
    set nome_produto(v) { this.#nome_produto = v; }

    get numero_lote() { return this.#numero_lote; }
    set numero_lote(v) { this.#numero_lote = v; }

    get quantidade() { return this.#quantidade; }
    set quantidade(v) { this.#quantidade = v; }

    get motivo() { return this.#motivo; }
    set motivo(v) { this.#motivo = v; }

    get observacao() { return this.#observacao; }
    set observacao(v) { this.#observacao = v; }

    toJSON() {
        return {
            id_produto: this.#id_produto,
            id_lote: this.#id_lote,
            nome_produto: this.#nome_produto,
            numero_lote: this.#numero_lote,
            quantidade: this.#quantidade,
            motivo: this.#motivo,
            observacao: this.#observacao
        };
    }
}

module.exports = ItemDevolucaoModel;
