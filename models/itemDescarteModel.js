// Item de um descarte = quanto saiu de UM lote
// (tb_item_descarte)
// O motivo fica em cada item (Vencido, Avaria,
// Impróprio para consumo, Outro).
class ItemDescarteModel {

    #id_lote;
    #id_produto;
    #nome_produto;
    #numero_lote;
    #data_validade;
    #quantidade;
    #motivo;
    #observacao;
    #custo_unitario;

    constructor(id_lote, id_produto, nome_produto,
                numero_lote, data_validade, quantidade,
                motivo, observacao, custo_unitario) {
        this.#id_lote = id_lote;
        this.#id_produto = id_produto;
        this.#nome_produto = nome_produto;
        this.#numero_lote = numero_lote;
        this.#data_validade = data_validade;
        this.#quantidade = quantidade;
        this.#motivo = motivo;
        this.#observacao = observacao;
        // null = lote sem compra (não tem custo)
        this.#custo_unitario = custo_unitario;
    }

    // motivos aceitos (lista fixa - regra 3)
    static MOTIVOS = ["Vencido", "Avaria",
                      "Impróprio para consumo", "Outro"];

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

    get motivo() { return this.#motivo; }
    set motivo(v) { this.#motivo = v; }

    get observacao() { return this.#observacao; }
    set observacao(v) { this.#observacao = v; }

    get custo_unitario() { return this.#custo_unitario; }
    set custo_unitario(v) { this.#custo_unitario = v; }

    // prejuízo = quantidade x custo da compra do lote
    // (null quando o lote não veio de uma compra)
    prejuizo() {
        if (this.#custo_unitario == null) {
            return null;
        }
        let v = this.#quantidade * this.#custo_unitario;
        return Math.round(v * 100) / 100;
    }

    toJSON() {
        return {
            id_lote: this.#id_lote,
            id_produto: this.#id_produto,
            nome_produto: this.#nome_produto,
            numero_lote: this.#numero_lote,
            data_validade: this.#data_validade,
            quantidade: this.#quantidade,
            motivo: this.#motivo,
            observacao: this.#observacao,
            custo_unitario: this.#custo_unitario,
            prejuizo: this.prejuizo()
        };
    }
}

module.exports = ItemDescarteModel;
