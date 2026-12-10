const RelatorioMaisVendidosModel = require("../models/relatorioMaisVendidosModel");
const RelatorioDescartesModel = require("../models/relatorioDescartesModel");
const RelatorioPromocoesModel = require("../models/relatorioPromocoesModel");
const RelatorioLotesModel = require("../models/relatorioLotesModel");
const RelatorioEstoqueModel = require("../models/relatorioEstoqueModel");
const RelatorioFornecedoresModel = require("../models/relatorioFornecedoresModel");
const RelatorioPessoasModel = require("../models/relatorioPessoasModel");
const RelatorioFaturamentoModel = require("../models/relatorioFaturamentoModel");
const RelatorioDesperdicioModel = require("../models/relatorioDesperdicioModel");
const RelatorioDevolucoesModel = require("../models/relatorioDevolucoesModel");

// models usados para montar os <select> dos filtros
const categoriaModel = require("../models/categoriaModel");
const MarcaModel = require("../models/marcasModel");
const PessoaJuridicaModel = require("../models/PessoaJuridicaModel");
const funcionariosModel = require("../models/funcionariosModel");
const ProdutoModel = require("../models/produtoModel");
const ItemDescarteModel = require("../models/itemDescarteModel");

// funções de apoio (datas e filtros)

// data no formato AAAA-MM-DD (o mesmo do input type="date")
function formatarData(data) {
    let mes = String(data.getMonth() + 1).padStart(2, "0");
    let dia = String(data.getDate()).padStart(2, "0");
    return data.getFullYear() + "-" + mes + "-" + dia;
}

// hoje mais N dias (N negativo = dias atrás)
function somarDias(dias) {
    let data = new Date();
    data.setDate(data.getDate() + dias);
    return formatarData(data);
}

// confere se o texto é uma data AAAA-MM-DD
function dataValida(texto) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(texto || ""));
}

// "2026-12-05" -> "05/12/2026"
function dataBR(data) {
    return data.split("-").reverse().join("/");
}

// id escolhido no select (0 = "Todos")
function numeroOuZero(valor) {
    let numero = parseInt(valor);
    if (numero > 0) {
        return numero;
    }
    return 0;
}

// valor em reais opcional (vazio = null)
function valorOuNulo(valor) {
    if (valor == undefined || String(valor).trim() == "") {
        return null;
    }
    let numero = Number(String(valor).replace(",", "."));
    if (isNaN(numero) || numero < 0) {
        return null;
    }
    return numero;
}

// Lê o período da URL
function lerPeriodo(query) {
    let periodo = {
        inicio: somarDias(-30),
        fim: formatarData(new Date()),
        erro: ""
    };

    if (dataValida(query.inicio)) {
        periodo.inicio = query.inicio;
    }
    if (dataValida(query.fim)) {
        periodo.fim = query.fim;
    }
    if (periodo.fim < periodo.inicio) {
        periodo.erro = "A data final é anterior à data inicial.";
    }

    return periodo;
}

// listas dos <select> dos filtros

async function listarFornecedores() {
    let fornecedor = new PessoaJuridicaModel();
    let lista = await fornecedor.listar();

    // em ordem do nome que aparece na tela
    lista.sort(function (a, b) {
        let nomeA = a.nome_fantasia || a.razao_social;
        let nomeB = b.nome_fantasia || b.razao_social;
        return nomeA.localeCompare(nomeB);
    });

    return lista;
}

async function listarProdutos() {
    let produto = new ProdutoModel();
    let lista = await produto.listar();

    // em ordem alfabética
    lista.sort(function (a, b) {
        return a.nome.localeCompare(b.nome);
    });

    return lista;
}

class relatorioController {

    // GET /relatorios
    paginaInicial(req, res) {
        res.render("relatorios/index");
    }

    // GET /relatorios/mais-vendidos
    async maisVendidos(req, res) {

        let periodo = lerPeriodo(req.query);

        // Top 10 é o padrão; 0 = todos
        let limite = 10;
        if (req.query.limite != undefined) {
            limite = numeroOuZero(req.query.limite);
        }
        if (limite != 0 && limite != 10 && limite != 20) {
            limite = 10;
        }

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_categoria: numeroOuZero(req.query.categoria),
            id_marca: numeroOuZero(req.query.marca),
            id_fornecedor: numeroOuZero(req.query.fornecedor),
            limite: limite
        };

        let lista = [];
        if (periodo.erro == "") {
            let relatorio = new RelatorioMaisVendidosModel();
            lista = await relatorio.listar(filtros);
        }

        let totalQtd = 0;
        let totalValor = 0;
        for (let i = 0; i < lista.length; i++) {
            totalQtd += lista[i].quantidade;
            totalValor += lista[i].valor;
        }

        let categoria = new categoriaModel();
        let marca = new MarcaModel();

        res.render("relatorios/mais-vendidos", {
            lista: lista,
            filtros: filtros,
            erro: periodo.erro,
            totalQtd: totalQtd,
            totalValor: totalValor,
            periodoBR: dataBR(filtros.inicio) + " a " +
                dataBR(filtros.fim),
            listaCategorias: await categoria.listarCategorias(),
            listaMarcas: await marca.listarMarcas(),
            listaFornecedores: await listarFornecedores()
        });
    }

    // GET /relatorios/perdas
    async perdas(req, res) {

        let periodo = lerPeriodo(req.query);
        let erro = periodo.erro;

        let visao = req.query.visao == "ranking"
            ? "ranking" : "detalhado";

        // só aceita um dos motivos cadastrados
        let motivo = "";
        if (ItemDescarteModel.MOTIVOS.indexOf(req.query.motivo) >= 0) {
            motivo = req.query.motivo;
        }

        let filtros = {
            visao: visao,
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_categoria: numeroOuZero(req.query.categoria),
            id_fornecedor: numeroOuZero(req.query.fornecedor),
            id_funcionario: numeroOuZero(req.query.funcionario),
            motivo: motivo,
            // faixa de prejuízo: só na visão detalhada
            prejuizo_min: visao == "detalhado"
                ? valorOuNulo(req.query.min) : null,
            prejuizo_max: visao == "detalhado"
                ? valorOuNulo(req.query.max) : null
        };

        if (erro == "" && filtros.prejuizo_min != null &&
            filtros.prejuizo_max != null &&
            filtros.prejuizo_max < filtros.prejuizo_min) {
            erro = "O prejuízo máximo é menor que o mínimo.";
        }

        let lista = [];
        if (erro == "") {
            if (visao == "ranking") {
                lista = await new RelatorioDesperdicioModel()
                    .listar(filtros);
            }
            else {
                lista = await new RelatorioDescartesModel()
                    .listar(filtros);
            }
        }

        let totalQtd = 0;
        let totalPrejuizo = 0;
        let semCusto = 0;
        for (let i = 0; i < lista.length; i++) {
            totalQtd += lista[i].quantidade;

            if (visao == "ranking") {
                totalPrejuizo += lista[i].valor;
            }
            else if (lista[i].prejuizo == null) {
                semCusto++;
            }
            else {
                totalPrejuizo += lista[i].prejuizo;
            }
        }

        let funcionario = new funcionariosModel();
        let categoria = new categoriaModel();

        res.render("relatorios/perdas", {
            lista: lista,
            filtros: filtros,
            erro: erro,
            totalQtd: totalQtd,
            totalPrejuizo: totalPrejuizo,
            semCusto: semCusto,
            periodoBR: dataBR(filtros.inicio) + " a " +
                dataBR(filtros.fim),
            listaCategorias: await categoria.listarCategorias(),
            listaFornecedores: await listarFornecedores(),
            listaFuncionarios: await funcionario.listar(),
            listaMotivos: ItemDescarteModel.MOTIVOS
        });
    }

    // endereços antigos: viraram visões do relatório de perdas
    descartes(req, res) {
        let filtros = new URLSearchParams(req.query);
        filtros.set("visao", "detalhado");
        res.redirect("/relatorios/perdas?" + filtros.toString());
    }

    desperdicio(req, res) {
        let filtros = new URLSearchParams(req.query);
        filtros.set("visao", "ranking");
        res.redirect("/relatorios/perdas?" + filtros.toString());
    }

    // GET /relatorios/devolucoes
    async devolucoes(req, res) {

        let periodo = lerPeriodo(req.query);

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_categoria: numeroOuZero(req.query.categoria),
            id_produto: numeroOuZero(req.query.produto),
            id_funcionario: numeroOuZero(req.query.funcionario)
        };

        let lista = [];
        if (periodo.erro == "") {
            lista = await new RelatorioDevolucoesModel()
                .listar(filtros);
        }

        let totalQtd = 0;
        let totalValor = 0;
        let devolucoes = [];
        for (let i = 0; i < lista.length; i++) {
            totalQtd += lista[i].quantidade;
            totalValor += lista[i].valor;
            if (!devolucoes.includes(lista[i].devolucaoId)) {
                devolucoes.push(lista[i].devolucaoId);
            }
        }

        let funcionario = new funcionariosModel();
        let categoria = new categoriaModel();

        res.render("relatorios/devolucoes", {
            lista: lista,
            filtros: filtros,
            erro: periodo.erro,
            totalQtd: totalQtd,
            totalValor: Math.round(totalValor * 100) / 100,
            qtdDevolucoes: devolucoes.length,
            periodoBR: dataBR(filtros.inicio) + " a " +
                dataBR(filtros.fim),
            listaCategorias: await categoria.listarCategorias(),
            listaProdutos: await listarProdutos(),
            listaFuncionarios: await funcionario.listar()
        });
    }

    // GET /relatorios/promocoes
    async maisPromocoes(req, res) {

        let periodo = lerPeriodo(req.query);

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_categoria: numeroOuZero(req.query.categoria)
        };

        let lista = [];
        if (periodo.erro == "") {
            let relatorio = new RelatorioPromocoesModel();
            lista = await relatorio.listar(filtros);
        }

        let categoria = new categoriaModel();

        res.render("relatorios/promocoes", {
            lista: lista,
            filtros: filtros,
            erro: periodo.erro,
            periodoBR: dataBR(filtros.inicio) + " a " +
                dataBR(filtros.fim),
            listaCategorias: await categoria.listarCategorias()
        });
    }

    // GET /relatorios/lotes  (Situação dos lotes)
    async situacaoLotes(req, res) {

        let hoje = formatarData(new Date());

        // período de VALIDADE: padrão hoje até hoje + 7
        let inicio = hoje;
        let fim = somarDias(7);
        if (dataValida(req.query.inicio)) {
            inicio = req.query.inicio;
        }
        if (dataValida(req.query.fim)) {
            fim = req.query.fim;
        }

        let erro = "";
        if (fim < inicio) {
            erro = "A data final é anterior à data inicial.";
        }

        let estoque = "todos";
        if (req.query.estoque == "com" || req.query.estoque == "zerados") {
            estoque = req.query.estoque;
        }

        let filtros = {
            hoje: hoje,
            inicio: inicio,
            fim: fim,
            estoque: estoque,
            id_categoria: numeroOuZero(req.query.categoria),
            id_fornecedor: numeroOuZero(req.query.fornecedor),
            id_produto: numeroOuZero(req.query.produto)
        };

        let lista = [];
        if (erro == "") {
            let relatorio = new RelatorioLotesModel();
            lista = await relatorio.listar(filtros);
        }

        let totalRisco = 0;
        let semCusto = 0;
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].emRisco != null) {
                totalRisco += lista[i].emRisco;
            }
            else if (lista[i].quantidade > 0) {
                semCusto++;
            }
        }

        let categoria = new categoriaModel();

        res.render("relatorios/lotes", {
            lista: lista,
            filtros: filtros,
            erro: erro,
            totalRisco: totalRisco,
            semCusto: semCusto,
            periodoBR: dataBR(inicio) + " a " + dataBR(fim),
            listaCategorias: await categoria.listarCategorias(),
            listaFornecedores: await listarFornecedores(),
            listaProdutos: await listarProdutos()
        });
    }

    // GET /relatorios/estoque  (Posição de estoque)
    async posicaoEstoque(req, res) {

        let filtros = {
            id_categoria: numeroOuZero(req.query.categoria),
            id_marca: numeroOuZero(req.query.marca),
            zerados: req.query.zerados == "S"
        };

        let relatorio = new RelatorioEstoqueModel();
        let lista = await relatorio.listar(filtros);

        let totais = {
            estoque: 0,
            custo: 0,
            venda: 0,
            diferenca: 0,
            semCusto: 0
        };
        // produtos com estoque do cadastro diferente dos lotes
        let divergentes = 0;

        for (let i = 0; i < lista.length; i++) {
            totais.estoque += lista[i].estoque;
            totais.custo += lista[i].valorCusto;
            totais.venda += lista[i].valorVenda;
            totais.diferenca += lista[i].diferenca;
            if (lista[i].qtdSemCusto > 0) {
                totais.semCusto++;
            }
            if (lista[i].estoque != lista[i].qntCadastro) {
                divergentes++;
            }
        }

        let categoria = new categoriaModel();
        let marca = new MarcaModel();

        res.render("relatorios/estoque", {
            lista: lista,
            filtros: filtros,
            totais: totais,
            divergentes: divergentes,
            listaCategorias: await categoria.listarCategorias(),
            listaMarcas: await marca.listarMarcas()
        });
    }

    // GET /relatorios/fornecedores
    async fornecedores(req, res) {

        // padrão: só ativos
        let situacao = "S";
        if (req.query.situacao == "N" || req.query.situacao == "T") {
            situacao = req.query.situacao;
        }

        let filtros = {
            id_categoria: numeroOuZero(req.query.categoria),
            situacao: situacao
        };

        let relatorio = new RelatorioFornecedoresModel();
        let lista = await relatorio.listar(filtros);

        let categoria = new categoriaModel();

        res.render("relatorios/fornecedores", {
            lista: lista,
            filtros: filtros,
            listaCategorias: await categoria.listarCategorias()
        });
    }

    // GET /relatorios/pessoas
    async pessoas(req, res) {

        let tipo = "todos";
        if (req.query.tipo == "clientes" ||
            req.query.tipo == "funcionarios") {
            tipo = req.query.tipo;
        }

        let filtros = {
            tipo: tipo,
            nome: String(req.query.nome || "").trim().substring(0, 100)
        };

        let relatorio = new RelatorioPessoasModel();
        let lista = await relatorio.listar(filtros);

        let qtdClientes = 0;
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].tipo == "Cliente") {
                qtdClientes++;
            }
        }

        res.render("relatorios/pessoas", {
            lista: lista,
            filtros: filtros,
            qtdClientes: qtdClientes,
            qtdFuncionarios: lista.length - qtdClientes
        });
    }

    // GET /relatorios/faturamento
    async faturamento(req, res) {

        let periodo = lerPeriodo(req.query);

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim
        };

        let lista = [];
        if (periodo.erro == "") {
            let relatorio = new RelatorioFaturamentoModel();
            lista = await relatorio.listar(filtros);
        }

        let totalItens = 0;
        let totalValor = 0;
        for (let i = 0; i < lista.length; i++) {
            totalItens += lista[i].itens;
            totalValor += lista[i].valor;
        }

        res.render("relatorios/faturamento", {
            lista: lista,
            filtros: filtros,
            erro: periodo.erro,
            totalItens: totalItens,
            totalValor: totalValor,
            periodoBR: dataBR(filtros.inicio) + " a " +
                dataBR(filtros.fim)
        });
    }

}

module.exports = relatorioController;
