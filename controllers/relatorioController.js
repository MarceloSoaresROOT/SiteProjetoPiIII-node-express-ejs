const RelatorioModel = require("../models/relatorioModel");
const ItemDescarteModel = require("../models/itemDescarteModel");

// ---------- datas (fuso do servidor Node) ----------
function dataISO(d) {
    let ano = d.getFullYear();
    let mes = String(d.getMonth() + 1).padStart(2, "0");
    let dia = String(d.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

function hojeISO() {
    return dataISO(new Date());
}

// hoje menos N dias
function diasAtras(n) {
    let d = new Date();
    d.setDate(d.getDate() - n);
    return dataISO(d);
}

function dataValida(texto) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(texto || ""));
}

// "2026-12-05" -> "05/12/2026"
function dataBR(iso) {
    return iso.split("-").reverse().join("/");
}

function numeroOuZero(v) {
    let n = parseInt(v);
    return n > 0 ? n : 0;
}

// valor em reais opcional (vazio = null)
function valorOuNulo(v) {
    if (v == undefined || String(v).trim() == "") {
        return null;
    }
    let n = Number(String(v).replace(",", "."));
    return isNaN(n) || n < 0 ? null : n;
}

// Período padrão = últimos 30 dias (regra 2).
// Devolve também a mensagem de erro, se houver.
function lerPeriodo(query) {
    let inicio = dataValida(query.inicio)
        ? query.inicio : diasAtras(30);
    let fim = dataValida(query.fim)
        ? query.fim : hojeISO();
    let erro = "";

    if (fim < inicio) {
        erro = "A data final é anterior à data inicial.";
    }

    return { inicio, fim, erro };
}

class relatorioController {

    // GET /relatorios
    paginaInicial(req, res) {
        res.render("relatorios/index");
    }

    // GET /relatorios/mais-vendidos
    async maisVendidos(req, res) {

        let rel = new RelatorioModel();
        let periodo = lerPeriodo(req.query);

        // Top 10 é o padrão (regra 4); 0 = todos
        let limite = req.query.limite == undefined
            ? 10 : numeroOuZero(req.query.limite);
        if (![0, 10, 20].includes(limite)) {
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

        let linhas = periodo.erro == ""
            ? await rel.maisVendidos(filtros) : [];

        let totalQtd = 0;
        let totalValor = 0;
        linhas.forEach(function (l) {
            totalQtd += l.quantidade;
            totalValor += l.valor;
        });

        res.render("relatorios/mais-vendidos", {
            filtros,
            erro: periodo.erro,
            linhas,
            totalQtd,
            totalValor,
            periodoBR: dataBR(filtros.inicio) + " a " +
                       dataBR(filtros.fim),
            categorias: await rel.listarCategorias(),
            marcas: await rel.listarMarcas(),
            fornecedores: await rel.listarFornecedores()
        });
    }

    // GET /relatorios/descartes
    async descartes(req, res) {

        let rel = new RelatorioModel();
        let periodo = lerPeriodo(req.query);
        let erro = periodo.erro;

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_fornecedor: numeroOuZero(req.query.fornecedor),
            id_funcionario: numeroOuZero(req.query.funcionario),
            motivo: ItemDescarteModel.MOTIVOS
                .includes(req.query.motivo)
                ? req.query.motivo : "",
            prejuizo_min: valorOuNulo(req.query.min),
            prejuizo_max: valorOuNulo(req.query.max)
        };

        if (erro == "" && filtros.prejuizo_min != null
            && filtros.prejuizo_max != null
            && filtros.prejuizo_max < filtros.prejuizo_min) {
            erro = "O prejuízo máximo é menor que o mínimo.";
        }

        let linhas = erro == ""
            ? await rel.descartes(filtros) : [];

        let totalQtd = 0;
        let totalPrejuizo = 0;
        let semCusto = 0;
        linhas.forEach(function (l) {
            totalQtd += l.quantidade;
            if (l.prejuizo == null) {
                semCusto++;
            } else {
                totalPrejuizo += l.prejuizo;
            }
        });

        res.render("relatorios/descartes", {
            filtros,
            erro,
            linhas,
            totalQtd,
            totalPrejuizo,
            semCusto,
            periodoBR: dataBR(filtros.inicio) + " a " +
                       dataBR(filtros.fim),
            fornecedores: await rel.listarFornecedores(),
            funcionarios: await rel.listarFuncionarios(),
            motivos: ItemDescarteModel.MOTIVOS
        });
    }

    // GET /relatorios/promocoes
    async maisPromocoes(req, res) {

        let rel = new RelatorioModel();
        let periodo = lerPeriodo(req.query);

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_categoria: numeroOuZero(req.query.categoria)
        };

        let linhas = periodo.erro == ""
            ? await rel.maisPromocoes(filtros) : [];

        res.render("relatorios/promocoes", {
            filtros,
            erro: periodo.erro,
            linhas,
            periodoBR: dataBR(filtros.inicio) + " a " +
                       dataBR(filtros.fim),
            categorias: await rel.listarCategorias()
        });
    }

    // GET /relatorios/lotes  (Situação dos lotes)
    async situacaoLotes(req, res) {

        let rel = new RelatorioModel();
        let hoje = hojeISO();

        // período de VALIDADE: padrão hoje até hoje + 7
        let inicio = dataValida(req.query.inicio)
            ? req.query.inicio : hoje;
        let fim = dataValida(req.query.fim)
            ? req.query.fim : diasAtras(-7);
        let erro = fim < inicio
            ? "A data final é anterior à data inicial." : "";

        let estoque = ["todos", "com", "zerados"]
            .includes(req.query.estoque)
            ? req.query.estoque : "todos";

        let filtros = {
            hoje: hoje,
            inicio: inicio,
            fim: fim,
            estoque: estoque,
            id_categoria: numeroOuZero(req.query.categoria),
            id_fornecedor: numeroOuZero(req.query.fornecedor),
            id_produto: numeroOuZero(req.query.produto)
        };

        let linhas = erro == ""
            ? await rel.situacaoLotes(filtros) : [];

        let totalRisco = 0;
        let semCusto = 0;
        linhas.forEach(function (l) {
            if (l.em_risco != null) {
                totalRisco += l.em_risco;
            } else if (l.quantidade > 0) {
                semCusto++;
            }
        });

        res.render("relatorios/lotes", {
            filtros,
            erro,
            linhas,
            totalRisco,
            semCusto,
            periodoBR: dataBR(inicio) + " a " + dataBR(fim),
            categorias: await rel.listarCategorias(),
            fornecedores: await rel.listarFornecedores(),
            produtos: await rel.listarProdutos()
        });
    }

    // GET /relatorios/estoque  (Posição de estoque)
    async posicaoEstoque(req, res) {

        let rel = new RelatorioModel();

        let filtros = {
            id_categoria: numeroOuZero(req.query.categoria),
            id_marca: numeroOuZero(req.query.marca),
            zerados: req.query.zerados == "S"
        };

        let linhas = await rel.posicaoEstoque(filtros);

        let totais = { estoque: 0, custo: 0, venda: 0,
                       diferenca: 0, semCusto: 0 };
        linhas.forEach(function (l) {
            totais.estoque += l.estoque;
            totais.custo += l.valor_custo;
            totais.venda += l.valor_venda;
            totais.diferenca += l.diferenca;
            if (l.qtd_sem_custo > 0) {
                totais.semCusto++;
            }
        });

        res.render("relatorios/estoque", {
            filtros,
            linhas,
            totais,
            categorias: await rel.listarCategorias(),
            marcas: await rel.listarMarcas()
        });
    }

    // GET /relatorios/fornecedores
    async fornecedores(req, res) {

        let rel = new RelatorioModel();

        let filtros = {
            id_categoria: numeroOuZero(req.query.categoria),
            // padrão: só ativos
            situacao: ["S", "N", "T"].includes(req.query.situacao)
                ? req.query.situacao : "S"
        };

        let linhas = await rel.listaFornecedores(filtros);

        res.render("relatorios/fornecedores", {
            filtros,
            linhas,
            categorias: await rel.listarCategorias()
        });
    }

    // GET /relatorios/pessoas
    async pessoas(req, res) {

        let rel = new RelatorioModel();

        let filtros = {
            tipo: ["todos", "clientes", "funcionarios"]
                .includes(req.query.tipo)
                ? req.query.tipo : "todos",
            nome: String(req.query.nome || "").trim()
                .substring(0, 100)
        };

        let linhas = await rel.listaPessoas(filtros);

        let qtdClientes = linhas.filter(function (l) {
            return l.tipo == "Cliente";
        }).length;

        res.render("relatorios/pessoas", {
            filtros,
            linhas,
            qtdClientes,
            qtdFuncionarios: linhas.length - qtdClientes
        });
    }

    // GET /relatorios/faturamento
    async faturamento(req, res) {

        let rel = new RelatorioModel();
        let periodo = lerPeriodo(req.query);

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim
        };

        let linhas = periodo.erro == ""
            ? await rel.faturamento(filtros) : [];

        let totalItens = 0;
        let totalValor = 0;
        linhas.forEach(function (l) {
            totalItens += l.itens;
            totalValor += l.valor;
        });

        res.render("relatorios/faturamento", {
            filtros,
            erro: periodo.erro,
            linhas,
            totalItens,
            totalValor,
            periodoBR: dataBR(filtros.inicio) + " a " +
                       dataBR(filtros.fim)
        });
    }

    // GET /relatorios/desperdicio
    async desperdicio(req, res) {

        let rel = new RelatorioModel();
        let periodo = lerPeriodo(req.query);

        let filtros = {
            inicio: periodo.inicio,
            fim: periodo.fim,
            id_categoria: numeroOuZero(req.query.categoria)
        };

        let linhas = periodo.erro == ""
            ? await rel.desperdicio(filtros) : [];

        let totalQtd = 0;
        let totalValor = 0;
        linhas.forEach(function (l) {
            totalQtd += l.quantidade;
            totalValor += l.valor;
        });

        res.render("relatorios/desperdicio", {
            filtros,
            erro: periodo.erro,
            linhas,
            totalQtd,
            totalValor,
            periodoBR: dataBR(filtros.inicio) + " a " +
                       dataBR(filtros.fim),
            categorias: await rel.listarCategorias()
        });
    }
}

module.exports = relatorioController;
