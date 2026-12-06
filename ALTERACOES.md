# GreenGo – Alterações da versão v6

Comparação com a versão que estava no GitHub antes desta atualização.
Resumo: **40 arquivos novos, 15 alterados e 8 removidos**.

Responsável: Samuel – parte de **Devolução, Descarte e Relatórios**
(PI III – 3º termo ADS). Data: 05/12/2026.

---

## 1. O que mudou no sistema

| Função | O que faz |
|---|---|
| **Login de funcionário** | Toda a área de Gestão agora exige login (e-mail e senha). Funcionário = pessoa física **com matrícula**. Nome e botão **Sair** no menu. |
| **Efetuar Compra** | Registra a compra junto ao fornecedor. **Cada item cria um lote** (número, validade, quantidade, custo) e soma no estoque do produto. |
| **Definir Promoção** | Coloca em promoção os lotes próximos do vencimento. Preço automático pelo % ou digitado à mão. Lista com status Vigente / Agendada / Encerrada e botão Encerrar. |
| **Efetuar Descarte** | Retira do estoque lotes vencidos, avariados ou impróprios, com motivo por item. Mostra o prejuízo (quantidade x custo da compra). |
| **Relatórios (9)** | Mais vendidos, Faturamento, Posição de estoque, Situação dos lotes, Mais em promoção, Descartes, Desperdício, Fornecedores e Pessoas. Todos com filtros e botão Imprimir / PDF. |
| **Transação no banco** | Compra, Promoção e Descarte gravam tudo ou nada (`ExecutaTransacao` em `db/database.js`), como pede a documentação. |

## 2. Mudanças de regra que afetam o grupo

- **Lote nasce na compra.** A tela **Gestão de lotes foi removida**. A consulta
  de lotes está no relatório **Situação dos lotes** (com e sem estoque, por
  período de validade).
- **Estoque do produto é só leitura.** Em Gestão de Produtos o campo de
  quantidade não é mais editável: produto novo começa com 0 e o estoque só
  muda por Compra, Pedido, Descarte e Devolução.
- **Menus mais limpos.** Saíram os links "Cliente" e "Fornecedor" do
  cabeçalho e do rodapé (já estão nos cards da Gestão). Na página inicial
  ficou o link **"Área do funcionário"**.
- **Gestão reorganizada** em 4 seções: Gestão de pessoas, Gestão do catálogo,
  Operações de estoque e Relatórios.

## 3. Banco de dados (já aplicado no banco da nuvem)

| Tabela | Alteração |
|---|---|
| `tb_categoria` | Coluna nova `nome` VARCHAR(100), obrigatória e única |
| `tb_compra` | Coluna nova `id_funcionario` + chave estrangeira para `tb_pessoa_fisica` |
| `tb_descarte` | Chave estrangeira de `id_funcionario` para `tb_pessoa_fisica` |

Foram incluídos **dados de teste** (funcionários, fornecedores, clientes,
compras, pedidos, promoções e descartes). Os 10 descartes antigos de teste,
gravados fora do sistema, foram apagados.

## 4. Arquivos

### Novos (40)

| Função | Arquivos |
|---|---|
| Login | `controllers/loginController.js`, `routes/loginRoute.js`, `models/funcionarioModel.js`, `middlewares/autenticacao.js`, `views/login/login.ejs`, `public/js/validacao/login-funcionario.js` |
| Compra | `controllers/compraController.js`, `routes/compraRoute.js`, `models/compraModel.js`, `models/itemCompraModel.js`, `views/compras/compra.ejs`, `public/js/compra/compra.js` |
| Promoção | `controllers/promocaoController.js`, `routes/promocaoRoute.js`, `models/promocaoModel.js`, `models/itemPromocaoModel.js`, `views/promocoes/promocao.ejs`, `public/js/promocao/promocao.js` |
| Descarte | `controllers/descarteController.js`, `routes/descarteRoute.js`, `models/descarteModel.js`, `models/itemDescarteModel.js`, `views/descartes/descarte.ejs`, `public/js/descarte/descarte.js` |
| Relatórios | `controllers/relatorioController.js`, `routes/relatorioRoute.js`, `models/relatorioModel.js`, `public/js/relatorio/relatorio.js`, `views/relatorios/` (10 telas + `partials/topo.ejs` e `partials/rodape.ejs`) |

### Alterados (15)

| Arquivo | O que mudou |
|---|---|
| `server.js` | Sessão (`express-session`), leitura de formulários, rotas novas, Gestão protegida por login, rota de lotes removida |
| `db/database.js` | Método `ExecutaTransacao` (commit / rollback) |
| `db/schema.sql` | `tb_categoria.nome`, `tb_compra.id_funcionario`, FKs de compra e descarte |
| `package.json` | Dependência `express-session` |
| `routes/hortifrutirouter.js` | `/gestao-produtos` exige login |
| `models/produtoModel.js` | Cadastro grava estoque 0; alteração não mexe no estoque |
| `views/produtos/cadastro-produto.ejs`, `alterarProduto.ejs` | Campo de estoque só leitura; corrigido o id do campo que impedia salvar a alteração |
| `views/gestao/gestao-produtos.ejs` | 4 seções de cards, nome e Sair no menu |
| `views/home/index.ejs` | Link "Área do funcionário" no lugar de Cliente / Fornecedor / Gestão |
| `views/marcas/marcas.ejs`, `views/categorias/categorias.ejs`, `views/usuarios/clientes/cadastro-clientes.ejs`, `views/usuarios/fornecedor/cadastro-fornecedores.ejs`, `views/usuarios/funcionarios/funcionarios.ejs` | Só cabeçalho (nome e Sair) e rodapé (sem links). A função de cada tela não mudou. |

### Removidos (8)

`routes/loteRoute.js`, `controllers/loteController.js`, `models/loteModel.js`,
`views/lotes/lote.ejs`, `views/lotes/alterarLote.ejs`,
`public/js/produtos/lote.js`, `public/js/produtos/loteAlterar.js`,
`public/js/produtos/deletarLote.js`

## 5. Como rodar depois de baixar

```powershell
npm install
npm start
```

Acesse `http://localhost:5000/gestao-produtos` e entre com um funcionário de teste:

| E-mail | Senha |
|---|---|
| admin@greengo.com.br | 123456 |
| ana.souza@greengo.com.br | 123456 |
| carlos.lima@greengo.com.br | 123456 |

## 6. Pendências

- Documentação: atualizar diagramas conforme a **lista de conferência** compartilhada.
- `db/schema.sql` ainda não traz as colunas criadas direto no banco pelo grupo
  (ex.: `item_valorUnitario`, `quantidade_inicial`): gerar de novo pelo Workbench.
- `tb_pedido` não tem coluna `status` (o diagrama tem).
- Alguns produtos têm o estoque do cadastro diferente da soma dos lotes
  (aparecem com ⚠ no relatório Posição de estoque).
- A tela de **Devolução** não está no projeto.
