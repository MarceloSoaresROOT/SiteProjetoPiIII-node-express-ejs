// JavaScript da página inicial (loja)

function scrollToProducts() {
    document.getElementById('produtos').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Filtro e pesquisa
function filtrarPorCategoria(categoria) {
    var produtos = document.querySelectorAll('#produtos-grid .produto');
    var botoes = document.querySelectorAll('.filtro-btn');

    for (var i = 0; i < botoes.length; i++) {
        botoes[i].classList.remove('active');
        botoes[i].setAttribute('aria-pressed', 'false');
        if (botoes[i].getAttribute('data-categoria') == categoria) {
            botoes[i].classList.add('active');
            botoes[i].setAttribute('aria-pressed', 'true');
        }
    }

    var visiveis = 0;
    for (var j = 0; j < produtos.length; j++) {
        var catProduto = produtos[j].getAttribute('data-categoria');
        var ehPromo = produtos[j].classList.contains('produto-promo');
        var mostrar;

        if (categoria == 'todos') {
            // na aba "Todos" não mostra os cards de promoção (evita duplicar o produto)
            mostrar = !ehPromo;
        } else {
            mostrar = (catProduto == categoria);
        }

        produtos[j].style.display = mostrar ? '' : 'none';
        if (mostrar) visiveis++;
    }

    // categoria sem produto: avisa na tela (e no leitor de tela)
    avisarSemResultado(visiveis, 'Nenhum produto nesta categoria no momento.');

    scrollToProducts();
}

function avisarSemResultado(visiveis, texto) {
    var aviso = document.getElementById('no-results');
    if (aviso == null) return;
    var paragrafo = document.getElementById('textoSemResultado');
    if (paragrafo != null) paragrafo.textContent = texto;
    aviso.style.display = visiveis == 0 ? 'block' : 'none';
}

function pesquisarProdutos() {
    var texto = document.getElementById('search-input').value.toLowerCase();
    var produtos = document.querySelectorAll('#produtos-grid .produto');

    var visiveis = 0;

    for (var i = 0; i < produtos.length; i++) {
        var nome = produtos[i].getAttribute('data-name');
        if (nome == null) nome = produtos[i].querySelector('h3').innerHTML;
        var ehPromo = produtos[i].classList.contains('produto-promo');
        var mostrar;

        // sem texto digitado: volta ao padrão (promoções escondidas)
        if (texto == '') {
            mostrar = !ehPromo;
        } else {
            mostrar = nome.toLowerCase().indexOf(texto) >= 0;
        }

        produtos[i].style.display = mostrar ? '' : 'none';
        if (mostrar) visiveis++;
    }

    // avisa (também para o leitor de tela) quando nada foi encontrado
    avisarSemResultado(visiveis, 'Nenhum produto encontrado para sua busca.');
}

// Carrinho (localStorage + backend)
document.addEventListener('DOMContentLoaded', function () {

    let listaCarrinho = [];

    let donoAtual = 'visitante';
    if (typeof idClienteLogado !== 'undefined' && idClienteLogado > 0) {
        donoAtual = String(idClienteLogado);
    }

    let donoSalvo = localStorage.getItem('carrinhoDono') || 'visitante';

    // carrinho de outra pessoa: começa vazio
    if (donoSalvo != 'visitante' && donoSalvo != donoAtual) {
        localStorage.removeItem('carrinho');
    }
    localStorage.setItem('carrinhoDono', donoAtual);

    let carrinho = localStorage.getItem('carrinho');
    if (carrinho) {
        try {
            listaCarrinho = JSON.parse(carrinho);
        } catch (e) {
            listaCarrinho = [];
        }
    }

    atualizarContador();
    calcularValorTotal();

    // esconde os cards de promoção na aba "Todos" (aparecem só na aba Promoção)
    filtrarPorCategoriaSemScroll('todos');

    // lê todos os botões "adicionar ao carrinho" e liga o evento de click
    let btns = document.querySelectorAll('.addCarrinho');
    for (let i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', adicionarAoCarrinho);
    }

    let modalCarrinhoEl = document.getElementById('modalCarrinho');
    if (modalCarrinhoEl) modalCarrinhoEl.addEventListener('show.bs.modal', abrirCarrinho);

    let btnConfirmar = document.querySelector('#btnConfirmar');
    if (btnConfirmar) btnConfirmar.addEventListener('click', confirmarPedido);

    // aplica o filtro inicial sem rolar a página
    function filtrarPorCategoriaSemScroll(categoria) {
        var produtos = document.querySelectorAll('#produtos-grid .produto');
        for (var j = 0; j < produtos.length; j++) {
            var catProduto = produtos[j].getAttribute('data-categoria');
            var ehPromo = produtos[j].classList.contains('produto-promo');
            var mostrar = (categoria == 'todos') ? !ehPromo : (catProduto == categoria);
            produtos[j].style.display = mostrar ? '' : 'none';
        }
    }

    function salvarCarrinho() {
        localStorage.setItem('carrinho', JSON.stringify(listaCarrinho));
        localStorage.setItem('carrinhoDono', donoAtual);
        atualizarContador();
        calcularValorTotal();
    }

    // um item do carrinho é identificado por produto + promoção + lote
    function mesmoItem(item, id, idPromo, idLote) {
        return String(item.id) == String(id) &&
            String(item.id_promocao || '') == String(idPromo || '') &&
            String(item.id_lote || '') == String(idLote || '');
    }

    function confirmarPedido() {
        let btn = document.querySelector('#btnConfirmar');

        if (listaCarrinho.length == 0) {
            mostrarAviso('Coloque um item no carrinho.', 'erro');
            return;
        }

        btn.disabled = true; // evita clique duplo e pedido repetido

        // envia só o que o backend precisa
        let itensPedido = [];
        for (let i = 0; i < listaCarrinho.length; i++) {
            itensPedido.push({
                id: listaCarrinho[i].id,
                nome: listaCarrinho[i].nome,
                quantidade: listaCarrinho[i].quantidade,
                id_promocao: listaCarrinho[i].id_promocao || null,
                id_lote: listaCarrinho[i].id_lote || null
            });
        }

        fetch('/pedidos/gravar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itensPedido)
        })
            .then(function (resposta) {
                return resposta.json();
            })
            .then(function (corpo) {
                if (corpo.ok) {
                    listaCarrinho = [];
                    localStorage.removeItem('carrinho');
                    window.location.href = '/pedidos/' + corpo.id_pedido + '/entrega';
                } else {
                    mostrarAviso(corpo.msg, 'erro');
                    btn.disabled = false;
                }
            })
            .catch(function () {
                mostrarAviso('Erro de conexão com o servidor.', 'erro');
                btn.disabled = false;
            });
    }

    function excluirProdutoCarrinho() {
        let indice = Number(this.dataset.indice);
        listaCarrinho.splice(indice, 1);

        salvarCarrinho();
        abrirCarrinho();
    }

    // + e - da quantidade dentro do carrinho
    function mudarQuantidade() {
        let indice = Number(this.dataset.indice);
        let passo = Number(this.dataset.passo);
        let item = listaCarrinho[indice];
        if (!item) return;

        let nova = Number(item.quantidade) + passo;

        if (nova < 1) return;

        if (item.estoque && nova > Number(item.estoque)) {
            mostrarAviso('Só temos ' + item.estoque + ' unidade(s) de ' +
                item.nome + ' disponíveis.', 'erro');
            return;
        }

        item.quantidade = nova;
        salvarCarrinho();
        abrirCarrinho();
    }

    // formata o valor no padrão brasileiro: R$ 3,50
    function formatarMoeda(valor) {
        return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function calcularValorTotal() {
        let valorTotal = 0;
        for (let i = 0; i < listaCarrinho.length; i++) {
            valorTotal += listaCarrinho[i].quantidade * listaCarrinho[i].preco;
        }
        let campo = document.querySelector('#valorTotalPedido');
        if (campo) campo.innerHTML = 'Valor total do pedido: ' + formatarMoeda(valorTotal);
    }

    function atualizarContador() {
        // o contador mostra o total de unidades
        let unidades = 0;
        for (let i = 0; i < listaCarrinho.length; i++) {
            unidades += Number(listaCarrinho[i].quantidade);
        }

        let contador = document.querySelector('#contadorCarrinho');
        if (contador) contador.innerHTML = unidades;

        let iconeCarrinho = document.querySelector('.cart-icon');
        if (iconeCarrinho) {
            iconeCarrinho.setAttribute('aria-label',
                'Carrinho de compras, ' + unidades + ' item(ns)');
        }
    }

    function abrirCarrinho() {
        let corpoModal = document.getElementById('modalCarrinhoCorpo');
        if (!corpoModal) return;

        if (listaCarrinho.length == 0) {
            corpoModal.innerHTML = 'Carrinho vazio!';
            return;
        }

        let linhas = '';
        for (let i = 0; i < listaCarrinho.length; i++) {
            let item = listaCarrinho[i];

            // item em promoção: mostra o preço antigo riscado e o preço com desconto
            let precoHtml = formatarMoeda(item.preco);
            if (item.preco_original) {
                precoHtml = `<small class="text-muted text-decoration-line-through">
                               ${formatarMoeda(item.preco_original)}
                             </small><br>${formatarMoeda(item.preco)}`;
            }

            let selo = item.id_promocao
                ? ' <span class="badge text-bg-warning text-dark">Oferta</span>'
                : '';

            linhas += `<tr>
                   <td><img width="50" src="${item.imagem}" alt="" /></td>
                   <td>${item.nome}${selo}</td>
                   <td>${precoHtml}</td>
                   <td>
                     <div class="d-flex align-items-center gap-1">
                       <button type="button" class="btn btn-sm btn-outline-secondary btnQtd"
                               data-indice="${i}" data-passo="-1"
                               aria-label="Diminuir quantidade de ${item.nome}">-</button>
                       <span class="px-2">${item.quantidade}</span>
                       <button type="button" class="btn btn-sm btn-outline-secondary btnQtd"
                               data-indice="${i}" data-passo="1"
                               aria-label="Aumentar quantidade de ${item.nome}">+</button>
                     </div>
                   </td>
                   <td>${formatarMoeda(item.quantidade * item.preco)}</td>
                   <td>
                     <button type="button" data-indice="${i}" class="btn btn-danger excluirCarrinho"
                             aria-label="Remover ${item.nome} do carrinho"
                             title="Remover do carrinho">
                       <i class="bi bi-trash" aria-hidden="true"></i>
                     </button>
                   </td>
                 </tr>`;
        }

        corpoModal.innerHTML = `<table class="table align-middle">
                              <thead>
                                <tr>
                                  <th>Imagem</th><th>Nome</th><th>Valor Unitário</th>
                                  <th>Quantidade</th><th>Valor Total</th><th>Ações</th>
                                </tr>
                              </thead>
                              <tbody>${linhas}</tbody>
                            </table>`;

        let btnsExcluir = document.querySelectorAll('.excluirCarrinho');
        for (let i = 0; i < btnsExcluir.length; i++) {
            btnsExcluir[i].addEventListener('click', excluirProdutoCarrinho);
        }

        let btnsQtd = document.querySelectorAll('.btnQtd');
        for (let i = 0; i < btnsQtd.length; i++) {
            btnsQtd[i].addEventListener('click', mudarQuantidade);
        }
    }

    function adicionarAoCarrinho() {
        let produtoId = this.dataset.produto;
        let idPromo = this.dataset.promocao || null;
        let idLote = this.dataset.lote || null;
        let precoPromo = this.dataset.precoPromo || null; // vem de data-preco-promo
        let estoque = Number(this.dataset.estoque || 0);
        let that = this;

        if (!produtoId) {
            mostrarAviso('Produto não encontrado.', 'erro');
            return;
        }

        // já está no carrinho? só soma 1
        let existente = null;
        for (let i = 0; i < listaCarrinho.length; i++) {
            if (mesmoItem(listaCarrinho[i], produtoId, idPromo, idLote)) {
                existente = listaCarrinho[i];
            }
        }

        let p = null;

        if (existente != null) {
            if (estoque > 0 && existente.quantidade + 1 > estoque) {
                mostrarAviso('Só temos ' + estoque + ' unidade(s) de ' +
                    existente.nome + ' disponíveis.', 'erro');
                return;
            }
            existente.quantidade += 1;
        } else {
            // busca os dados completos do produto no backend
            p = fetch('/produtos/obter/' + produtoId)
                .then(function (response) {
                    return response.json();
                })
                .then(function (corpo) {
                    let item = corpo.produto;
                    item.quantidade = 1;
                    item.estoque = estoque;

                    // se veio de um card de promoção, usa o preço com desconto
                    if (precoPromo) {
                        item.preco_original = item.preco;
                        item.preco = Number(precoPromo);
                        item.id_promocao = idPromo;
                        item.id_lote = idLote;
                    }

                    listaCarrinho.push(item);
                });
        }

        // guarda o texto do botão para voltar a ele depois
        if (!that.dataset.textoOriginal) {
            that.dataset.textoOriginal = that.innerHTML;
        }

        Promise.all([p])
            .then(function () {
                salvarCarrinho();
                that.innerHTML = "<i class='bi bi-check-lg' aria-hidden='true'></i> Adicionado!";
                setTimeout(function () {
                    that.innerHTML = that.dataset.textoOriginal;
                }, 3000);

                mostrarAvisoCarrinho(that.dataset.nome);
            })
            .catch(function () {
                mostrarAviso('Não foi possível adicionar o produto. Tente novamente.', 'erro');
            });
    }

    // Eventos gerais
    let botaoPesquisa = document.getElementById('search-btn');
    let campoPesquisa = document.getElementById('search-input');

    if (botaoPesquisa != null) botaoPesquisa.addEventListener('click', pesquisarProdutos);
    if (campoPesquisa != null) campoPesquisa.addEventListener('keyup', pesquisarProdutos);

    // Acessibilidade

    // aviso rápido no canto da tela quando o produto entra no carrinho
    function mostrarAvisoCarrinho(nomeProduto) {
        let aviso = document.getElementById('toastCarrinho');
        if (aviso == null) return;

        let texto = 'Produto adicionado ao carrinho';
        if (nomeProduto) texto = nomeProduto + ' adicionado ao carrinho';
        document.getElementById('textoToastCarrinho').textContent = texto;

        bootstrap.Toast.getOrCreateInstance(aviso, { delay: 3000 }).show();
    }
});
