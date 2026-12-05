const Database = require("../db/database");

const conexao = new Database();

// -----------------------------------------------------
// Relatórios gerenciais (saídas do sistema - RF_S)
//
// Todos os filtros entram como parâmetros (?) e nunca
// colados no texto do SQL: isso evita SQL Injection.
// O WHERE é montado aos poucos: cada filtro preenchido
// acrescenta uma condição e um valor.
//
// Fornecedor de um produto = fornecedor da COMPRA que
// criou o lote (lote -> item_compra -> compra -> PJ).
// Custo de um lote = itens_valor da tb_item_compra
// (custo UNITÁRIO pago ao fornecedor).
// -----------------------------------------------------

// nome do fornecedor (ou "Sem fornecedor" quando o
// lote não veio de uma compra)
const SQL_FORNECEDOR = `COALESCE(pj.nome_fantasia,
                                 pj.razao_social,
                                 'Sem fornecedor')`;

// nome da categoria (nome novo ou descrição antiga)
const SQL_CATEGORIA = `COALESCE(c.nome, c.descricao)`;

class RelatorioModel {

    // =================================================
    // 1) PRODUTOS MAIS VENDIDOS
    //    filtros: período, categoria, marca,
    //             fornecedor, limite (Top N)
    //    venda = todo item de pedido (a tb_pedido
    //    não tem status)
    // =================================================
    async maisVendidos(f) {

        let valores = [f.inicio, f.fim];
        let where = `WHERE pe.data_pedido >= ?
                       AND pe.data_pedido <
                           DATE_ADD(?, INTERVAL 1 DAY)`;

        if (f.id_categoria > 0) {
            where += " AND pr.id_categoria = ?";
            valores.push(f.id_categoria);
        }
        if (f.id_marca > 0) {
            where += " AND pr.id_marca = ?";
            valores.push(f.id_marca);
        }
        if (f.id_fornecedor > 0) {
            where += " AND co.id_pessoa = ?";
            valores.push(f.id_fornecedor);
        }

        let limite = "";
        if (f.limite > 0) {
            limite = "LIMIT ?";
            valores.push(f.limite);
        }

        let sql = `
            SELECT pr.id_produto, pr.nome,
                   ${SQL_CATEGORIA} AS categoria,
                   m.nome AS marca,
                   ${SQL_FORNECEDOR} AS fornecedor,
                   SUM(ip.itens_qntd) AS quantidade,
                   SUM(ip.itens_valor) AS valor,
                   COUNT(DISTINCT pe.id_pedido) AS pedidos
              FROM tb_item_pedido ip
             INNER JOIN tb_pedido pe
                ON pe.id_pedido = ip.id_pedido
             INNER JOIN tb_produto pr
                ON pr.id_produto = ip.id_produto
             INNER JOIN tb_categoria c
                ON c.id_categoria = pr.id_categoria
             INNER JOIN tb_marca m
                ON m.id_marca = pr.id_marca
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = ip.id_lote
              LEFT JOIN tb_compra co
                ON co.id_compra = ic.id_compra
              LEFT JOIN tb_pessoa_juridica pj
                ON pj.id_pessoa = co.id_pessoa
             ${where}
             GROUP BY pr.id_produto, pr.nome,
                      c.nome, c.descricao, m.nome,
                      pj.id_pessoa, pj.nome_fantasia,
                      pj.razao_social
             ORDER BY quantidade DESC, valor DESC
             ${limite}
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            return {
                nome: r.nome,
                categoria: r.categoria,
                marca: r.marca,
                fornecedor: r.fornecedor,
                quantidade: Number(r.quantidade),
                valor: Number(r.valor),
                pedidos: Number(r.pedidos)
            };
        });
    }

    // =================================================
    // 2) DESCARTES NO PERÍODO (uma linha por lote)
    //    filtros: período, fornecedor, funcionário,
    //             motivo, prejuízo mínimo e máximo
    //    prejuízo = quantidade x custo do lote
    // =================================================
    async descartes(f) {

        let valores = [f.inicio, f.fim];
        let where = `WHERE d.data_descarte >= ?
                       AND d.data_descarte <
                           DATE_ADD(?, INTERVAL 1 DAY)`;

        if (f.id_fornecedor > 0) {
            where += " AND co.id_pessoa = ?";
            valores.push(f.id_fornecedor);
        }
        if (f.id_funcionario > 0) {
            where += " AND d.id_funcionario = ?";
            valores.push(f.id_funcionario);
        }
        if (f.motivo != "") {
            where += " AND idc.motivo = ?";
            valores.push(f.motivo);
        }
        // regra 6: o filtro de valor vale por linha
        if (f.prejuizo_min != null) {
            where += " AND idc.itens_qntd * ic.itens_valor >= ?";
            valores.push(f.prejuizo_min);
        }
        if (f.prejuizo_max != null) {
            where += " AND idc.itens_qntd * ic.itens_valor <= ?";
            valores.push(f.prejuizo_max);
        }

        let sql = `
            SELECT d.id_descarte,
                   DATE_FORMAT(d.data_descarte,
                               '%d/%m/%Y %H:%i') AS data_br,
                   pr.nome, l.numero_lote,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   idc.itens_qntd, idc.motivo,
                   idc.observacao,
                   pf.nome AS funcionario,
                   ${SQL_FORNECEDOR} AS fornecedor,
                   ic.itens_valor AS custo,
                   idc.itens_qntd * ic.itens_valor
                     AS prejuizo
              FROM tb_item_descarte idc
             INNER JOIN tb_descarte d
                ON d.id_descarte = idc.id_descarte
             INNER JOIN tb_produto pr
                ON pr.id_produto = idc.id_produto
             INNER JOIN tb_lote l
                ON l.id_lote = idc.id_lote
             INNER JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = d.id_funcionario
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = idc.id_lote
              LEFT JOIN tb_compra co
                ON co.id_compra = ic.id_compra
              LEFT JOIN tb_pessoa_juridica pj
                ON pj.id_pessoa = co.id_pessoa
             ${where}
             ORDER BY d.data_descarte DESC,
                      d.id_descarte DESC, pr.nome
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            return {
                id_descarte: r.id_descarte,
                data: r.data_br,
                nome: r.nome,
                lote: r.numero_lote,
                validade: r.validade_br,
                quantidade: Number(r.itens_qntd),
                motivo: r.motivo,
                observacao: r.observacao || "",
                funcionario: r.funcionario,
                fornecedor: r.fornecedor,
                custo: r.custo == null ? null : Number(r.custo),
                prejuizo: r.prejuizo == null
                    ? null : Number(r.prejuizo)
            };
        });
    }

    // =================================================
    // 3) PRODUTOS QUE MAIS ENTRARAM EM PROMOÇÃO
    //    filtros: período, categoria
    //    conta a promoção se o período dela encosta
    //    no período escolhido (regra 7)
    // =================================================
    async maisPromocoes(f) {

        let valores = [f.fim, f.inicio];
        let where = `WHERE pm.data_inicio <= ?
                       AND pm.data_fim >= ?`;

        if (f.id_categoria > 0) {
            where += " AND pr.id_categoria = ?";
            valores.push(f.id_categoria);
        }

        let sql = `
            SELECT pr.id_produto, pr.nome,
                   ${SQL_CATEGORIA} AS categoria,
                   COUNT(DISTINCT pm.id_promocao)
                     AS promocoes,
                   COUNT(DISTINCT ip.id_lote) AS lotes,
                   SUM(ip.itens_qntd) AS unidades,
                   MAX(pm.percentual_desconto)
                     AS maior_desconto,
                   MIN(ip.itens_valor) AS menor_preco,
                   pr.preco
              FROM tb_item_promocao ip
             INNER JOIN tb_promocao pm
                ON pm.id_promocao = ip.id_promocao
             INNER JOIN tb_lote l
                ON l.id_lote = ip.id_lote
             INNER JOIN tb_produto pr
                ON pr.id_produto = l.id_produto
             INNER JOIN tb_categoria c
                ON c.id_categoria = pr.id_categoria
             ${where}
             GROUP BY pr.id_produto, pr.nome, pr.preco,
                      c.nome, c.descricao
             ORDER BY promocoes DESC, unidades DESC
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            return {
                nome: r.nome,
                categoria: r.categoria,
                promocoes: Number(r.promocoes),
                lotes: Number(r.lotes),
                unidades: Number(r.unidades),
                maior_desconto: Number(r.maior_desconto),
                menor_preco: Number(r.menor_preco),
                preco: Number(r.preco)
            };
        });
    }

    // =================================================
    // 4) SITUAÇÃO DOS LOTES
    //    filtros: período de VALIDADE (inicial/final),
    //             estoque (todos / com / zerados),
    //             categoria, fornecedor, produto
    //    mostra se o lote já está em promoção e quanto
    //    se perde se ele precisar ser descartado
    // =================================================
    async situacaoLotes(f) {

        let valores = [f.hoje, f.hoje, f.inicio, f.fim];
        let where = `WHERE l.data_validade >= ?
                       AND l.data_validade <= ?`;

        if (f.estoque == "com") {
            where += " AND l.quantidade_atual > 0";
        }
        if (f.estoque == "zerados") {
            where += " AND l.quantidade_atual = 0";
        }
        if (f.id_categoria > 0) {
            where += " AND pr.id_categoria = ?";
            valores.push(f.id_categoria);
        }
        if (f.id_fornecedor > 0) {
            where += " AND co.id_pessoa = ?";
            valores.push(f.id_fornecedor);
        }
        if (f.id_produto > 0) {
            where += " AND pr.id_produto = ?";
            valores.push(f.id_produto);
        }

        let sql = `
            SELECT l.id_lote, l.numero_lote,
                   l.quantidade_atual,
                   DATE_FORMAT(l.data_validade, '%d/%m/%Y')
                     AS validade_br,
                   DATEDIFF(l.data_validade, ?) AS dias,
                   pr.nome, pr.preco,
                   ${SQL_CATEGORIA} AS categoria,
                   ${SQL_FORNECEDOR} AS fornecedor,
                   ic.itens_valor AS custo,
                   (SELECT COUNT(*)
                      FROM tb_item_promocao ipr
                     INNER JOIN tb_promocao pm
                        ON pm.id_promocao = ipr.id_promocao
                     WHERE ipr.id_lote = l.id_lote
                       AND pm.ativa = 'S'
                       AND pm.data_fim >= ?)
                     AS em_promocao
              FROM tb_lote l
             INNER JOIN tb_produto pr
                ON pr.id_produto = l.id_produto
             INNER JOIN tb_categoria c
                ON c.id_categoria = pr.id_categoria
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = l.id_lote
              LEFT JOIN tb_compra co
                ON co.id_compra = ic.id_compra
              LEFT JOIN tb_pessoa_juridica pj
                ON pj.id_pessoa = co.id_pessoa
             ${where}
             ORDER BY l.data_validade, pr.nome
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            let custo = r.custo == null ? null : Number(r.custo);
            let qtd = Number(r.quantidade_atual);
            return {
                id_lote: r.id_lote,
                lote: r.numero_lote,
                nome: r.nome,
                categoria: r.categoria,
                fornecedor: r.fornecedor,
                validade: r.validade_br,
                dias: Number(r.dias),
                quantidade: qtd,
                preco: Number(r.preco),
                custo: custo,
                // quanto se perde se tudo for descartado
                // (só lotes com estoque e com custo)
                em_risco: custo == null || qtd == 0
                    ? null : Math.round(qtd * custo * 100) / 100,
                em_promocao: Number(r.em_promocao) > 0
            };
        });
    }

    // =================================================
    // 6) POSIÇÃO DE ESTOQUE (uma linha por produto)
    //    estoque = soma dos lotes do produto
    //    valor a custo = qtd x custo da compra do lote
    //    valor de venda = estoque x preço atual
    //    filtros: categoria, marca, mostrar zerados
    // =================================================
    async posicaoEstoque(f) {

        let valores = [];
        let where = "WHERE 1 = 1";

        if (f.id_categoria > 0) {
            where += " AND pr.id_categoria = ?";
            valores.push(f.id_categoria);
        }
        if (f.id_marca > 0) {
            where += " AND pr.id_marca = ?";
            valores.push(f.id_marca);
        }

        // sem "mostrar zerados": só produtos com estoque
        let having = f.zerados
            ? "" : "HAVING estoque > 0";

        let sql = `
            SELECT pr.id_produto, pr.nome, pr.preco,
                   pr.qnt AS qnt_cadastro,
                   ${SQL_CATEGORIA} AS categoria,
                   m.nome AS marca,
                   COALESCE(SUM(l.quantidade_atual), 0)
                     AS estoque,
                   SUM(CASE WHEN l.quantidade_atual > 0
                            THEN 1 ELSE 0 END) AS lotes,
                   DATE_FORMAT(MIN(CASE
                       WHEN l.quantidade_atual > 0
                       THEN l.data_validade END), '%d/%m/%Y')
                     AS validade_proxima,
                   COALESCE(SUM(l.quantidade_atual
                                * ic.itens_valor), 0)
                     AS valor_custo,
                   COALESCE(SUM(CASE WHEN ic.id_lote IS NOT NULL
                                     THEN l.quantidade_atual
                                     ELSE 0 END), 0)
                     AS qtd_com_custo
              FROM tb_produto pr
             INNER JOIN tb_categoria c
                ON c.id_categoria = pr.id_categoria
             INNER JOIN tb_marca m
                ON m.id_marca = pr.id_marca
              LEFT JOIN tb_lote l
                ON l.id_produto = pr.id_produto
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = l.id_lote
             ${where}
             GROUP BY pr.id_produto, pr.nome, pr.preco,
                      pr.qnt, c.nome, c.descricao, m.nome
             ${having}
             ORDER BY valor_custo DESC, pr.nome
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            let estoque = Number(r.estoque);
            let preco = Number(r.preco);
            let qtdComCusto = Number(r.qtd_com_custo);
            let custo = Number(r.valor_custo);
            let r2 = function (v) {
                return Math.round(v * 100) / 100;
            };
            return {
                nome: r.nome,
                categoria: r.categoria,
                marca: r.marca,
                estoque: estoque,
                qnt_cadastro: Number(r.qnt_cadastro),
                lotes: Number(r.lotes),
                validade_proxima: r.validade_proxima || "-",
                preco: preco,
                valor_custo: r2(custo),
                valor_venda: r2(estoque * preco),
                // diferença só dos lotes que têm custo,
                // para não "inventar" lucro
                diferenca: r2(qtdComCusto * preco - custo),
                qtd_sem_custo: estoque - qtdComCusto
            };
        });
    }

    // =================================================
    // 7) LISTA DE FORNECEDORES
    //    categoria = categorias dos produtos que o
    //    fornecedor já entregou (pelas compras)
    //    filtros: categoria, situação; ordem alfabética
    // =================================================
    async listaFornecedores(f) {

        let valores = [];
        let where = "WHERE 1 = 1";

        if (f.situacao == "S" || f.situacao == "N") {
            where += " AND p.ativo = ?";
            valores.push(f.situacao);
        }
        if (f.id_categoria > 0) {
            where += ` AND EXISTS (
                         SELECT 1
                           FROM tb_compra co
                          INNER JOIN tb_item_compra ic
                             ON ic.id_compra = co.id_compra
                          INNER JOIN tb_produto pr
                             ON pr.id_produto = ic.id_produto
                          WHERE co.id_pessoa = pj.id_pessoa
                            AND pr.id_categoria = ?)`;
            valores.push(f.id_categoria);
        }

        let sql = `
            SELECT pj.id_pessoa, pj.nome_fantasia,
                   pj.razao_social, pj.cnpj,
                   p.telefone, p.email, p.ativo,
                   (SELECT COUNT(*)
                      FROM tb_compra co
                     WHERE co.id_pessoa = pj.id_pessoa)
                     AS compras,
                   (SELECT GROUP_CONCAT(DISTINCT
                             COALESCE(c.nome, c.descricao)
                             ORDER BY COALESCE(c.nome, c.descricao)
                             SEPARATOR ', ')
                      FROM tb_compra co
                     INNER JOIN tb_item_compra ic
                        ON ic.id_compra = co.id_compra
                     INNER JOIN tb_produto pr
                        ON pr.id_produto = ic.id_produto
                     INNER JOIN tb_categoria c
                        ON c.id_categoria = pr.id_categoria
                     WHERE co.id_pessoa = pj.id_pessoa)
                     AS categorias
              FROM tb_pessoa_juridica pj
             INNER JOIN tb_pessoa p
                ON p.id_pessoa = pj.id_pessoa
             ${where}
             ORDER BY COALESCE(pj.nome_fantasia,
                               pj.razao_social)
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            return {
                nome_fantasia: r.nome_fantasia || "-",
                razao_social: r.razao_social,
                cnpj: r.cnpj,
                telefone: r.telefone || "-",
                email: r.email,
                ativo: r.ativo == "S",
                compras: Number(r.compras),
                categorias: r.categorias || "-"
            };
        });
    }

    // =================================================
    // 8) LISTA DE PESSOAS (pessoas físicas)
    //    funcionário = tem matrícula; cliente = não tem
    //    filtros: tipo, busca por nome; ordem alfabética
    // =================================================
    async listaPessoas(f) {

        let valores = [];
        let where = "WHERE p.tipo_pessoa = 'PF'";

        if (f.tipo == "funcionarios") {
            where += ` AND pf.matricula IS NOT NULL
                       AND pf.matricula <> ''`;
        }
        if (f.tipo == "clientes") {
            where += ` AND (pf.matricula IS NULL
                            OR pf.matricula = '')`;
        }
        if (f.nome != "") {
            where += " AND pf.nome LIKE ?";
            valores.push("%" + f.nome + "%");
        }

        let sql = `
            SELECT pf.id_pessoa, pf.nome, pf.cpf,
                   p.email, p.telefone, p.ativo,
                   pf.matricula, pf.cargo,
                   DATE_FORMAT(pf.data_admissao, '%d/%m/%Y')
                     AS admissao_br
              FROM tb_pessoa_fisica pf
             INNER JOIN tb_pessoa p
                ON p.id_pessoa = pf.id_pessoa
             ${where}
             ORDER BY pf.nome
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            let funcionario = r.matricula != null
                && r.matricula != "";
            return {
                nome: r.nome,
                cpf: r.cpf,
                email: r.email,
                telefone: r.telefone || "-",
                ativo: r.ativo == "S",
                tipo: funcionario ? "Funcionário" : "Cliente",
                matricula: funcionario ? r.matricula : "-",
                cargo: funcionario ? (r.cargo || "-") : "-",
                admissao: funcionario
                    ? (r.admissao_br || "-") : "-"
            };
        });
    }

    // =================================================
    // 9) FATURAMENTO POR PERÍODO (uma linha por pedido)
    //    faturamento = soma do valor_total dos pedidos
    //    filtro: período
    // =================================================
    async faturamento(f) {

        let sql = `
            SELECT pe.id_pedido,
                   DATE_FORMAT(pe.data_pedido,
                               '%d/%m/%Y %H:%i') AS data_br,
                   COALESCE(pf.nome, p.email) AS cliente,
                   (SELECT SUM(ip.itens_qntd)
                      FROM tb_item_pedido ip
                     WHERE ip.id_pedido = pe.id_pedido)
                     AS itens,
                   pe.valor_total
              FROM tb_pedido pe
             INNER JOIN tb_pessoa p
                ON p.id_pessoa = pe.id_pessoa
              LEFT JOIN tb_pessoa_fisica pf
                ON pf.id_pessoa = pe.id_pessoa
             WHERE pe.data_pedido >= ?
               AND pe.data_pedido <
                   DATE_ADD(?, INTERVAL 1 DAY)
             ORDER BY pe.data_pedido DESC, pe.id_pedido DESC
        `;

        let rows = await conexao.ExecutaComando(
            sql, [f.inicio, f.fim]
        );

        return rows.map(function (r) {
            return {
                id_pedido: r.id_pedido,
                data: r.data_br,
                cliente: r.cliente,
                itens: Number(r.itens || 0),
                valor: Number(r.valor_total)
            };
        });
    }

    // =================================================
    // 5) RANKING DE DESPERDÍCIO
    //    filtros: período, categoria
    //    ordem: valor do prejuízo e, no empate,
    //    quantidade (regra 9)
    // =================================================
    async desperdicio(f) {

        let valores = [f.inicio, f.fim];
        let where = `WHERE d.data_descarte >= ?
                       AND d.data_descarte <
                           DATE_ADD(?, INTERVAL 1 DAY)`;

        if (f.id_categoria > 0) {
            where += " AND pr.id_categoria = ?";
            valores.push(f.id_categoria);
        }

        let sql = `
            SELECT pr.id_produto, pr.nome,
                   ${SQL_CATEGORIA} AS categoria,
                   COUNT(DISTINCT idc.id_descarte)
                     AS descartes,
                   SUM(idc.itens_qntd) AS quantidade,
                   COALESCE(SUM(idc.itens_qntd
                                * ic.itens_valor), 0)
                     AS valor,
                   SUM(CASE WHEN ic.id_lote IS NULL
                            THEN idc.itens_qntd
                            ELSE 0 END)
                     AS qtd_sem_custo
              FROM tb_item_descarte idc
             INNER JOIN tb_descarte d
                ON d.id_descarte = idc.id_descarte
             INNER JOIN tb_produto pr
                ON pr.id_produto = idc.id_produto
             INNER JOIN tb_categoria c
                ON c.id_categoria = pr.id_categoria
              LEFT JOIN tb_item_compra ic
                ON ic.id_lote = idc.id_lote
             ${where}
             GROUP BY pr.id_produto, pr.nome,
                      c.nome, c.descricao
             ORDER BY valor DESC, quantidade DESC
        `;

        let rows = await conexao.ExecutaComando(sql, valores);

        return rows.map(function (r) {
            return {
                nome: r.nome,
                categoria: r.categoria,
                descartes: Number(r.descartes),
                quantidade: Number(r.quantidade),
                valor: Number(r.valor),
                qtd_sem_custo: Number(r.qtd_sem_custo)
            };
        });
    }

    // =================================================
    // Listas para os <select> dos filtros
    // =================================================
    async listarCategorias() {
        return await conexao.ExecutaComando(
            `SELECT id_categoria AS id,
                    COALESCE(nome, descricao) AS nome
               FROM tb_categoria
              ORDER BY nome`
        );
    }

    async listarMarcas() {
        return await conexao.ExecutaComando(
            `SELECT id_marca AS id, nome
               FROM tb_marca
              ORDER BY nome`
        );
    }

    async listarFornecedores() {
        return await conexao.ExecutaComando(
            `SELECT pj.id_pessoa AS id,
                    COALESCE(pj.nome_fantasia,
                             pj.razao_social) AS nome
               FROM tb_pessoa_juridica pj
              ORDER BY nome`
        );
    }

    async listarProdutos() {
        return await conexao.ExecutaComando(
            `SELECT id_produto AS id, nome
               FROM tb_produto
              ORDER BY nome`
        );
    }

    // funcionário = pessoa física com matrícula
    async listarFuncionarios() {
        return await conexao.ExecutaComando(
            `SELECT pf.id_pessoa AS id, pf.nome
               FROM tb_pessoa_fisica pf
              WHERE pf.matricula IS NOT NULL
                AND pf.matricula <> ''
              ORDER BY pf.nome`
        );
    }
}

module.exports = RelatorioModel;
