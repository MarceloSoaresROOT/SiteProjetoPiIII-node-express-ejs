const express = require("express");
const path = require("path");
const session = require("express-session");
const expressLayouts = require("express-ejs-layouts");
const { autenticar, autenticarCliente } = require("./middlewares/autenticacao");
const app = express();

// Configurações do EJS
app.set("view engine", "ejs");
app.set('views', path.join(__dirname, 'views'));

// Layout padrão das páginas (nav, rodapé e scripts do Bootstrap)
app.set('layout', './layout');
app.set('layout extractStyles', true);
app.set('layout extractScripts', true);
app.use(expressLayouts);

// Arquivos estáticos (css, js, imagens)
app.use(express.static(path.join(__dirname, 'public')));

// Lê JSON enviado pelo front-end
app.use(express.json({ limit: "2mb" }));

// Lê formulários HTML comuns (ex.: tela de login)
app.use(express.urlencoded({ extended: true }));

// Sessão: guarda o funcionário e o cliente logados
app.use(session({
    secret: "greengo-pi3-2026",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2 } // 2 horas
}));

// Deixa o funcionário e o cliente logados disponíveis em TODAS as views
app.use(function (req, res, next) {
    res.locals.funcionarioLogado = req.session.funcionario || null;
    res.locals.cliente = req.session.cliente || null;
    next();
});

// Rotas públicas
app.use("/", require("./routes/loginRoute"));
app.use("/", require("./routes/hortifrutirouter"));

// Pedidos: só para cliente logado
app.use("/pedidos", autenticarCliente, require("./routes/pedidoRoute"));
app.use("/perfil", autenticarCliente, require("./routes/pessoaRoute"));

// Rotas da Gestão: só para funcionário logado
app.use("/clientes", autenticar,
    require("./routes/clientesRoute"));
app.use("/funcionarios", autenticar,
    require("./routes/funcionariosRoute"));
app.use("/fornecedores", autenticar,
    require("./routes/pessoaJuridicaRoute"));
app.use("/produtos",
    require("./routes/produtosRoute"));
app.use("/marcas", autenticar,
    require("./routes/marcasRoute"));
app.use("/categorias", autenticar,
    require("./routes/categoriaRoute"));
app.use("/compras", autenticar,
    require("./routes/compraRoute"));
app.use("/promocoes", autenticar,
    require("./routes/promocaoRoute"));
app.use("/descartes", autenticar,
    require("./routes/descarteRoute"));
app.use("/relatorios", autenticar,
    require("./routes/relatorioRoute"));
app.use('/contas-receber', autenticar, require("./routes/contasReceberRoute"));
// Devolução: feita pelo funcionário (tela Descarte / Devolução)
app.use("/devolucoes", autenticar, require("./routes/devolucaoRoute"));
require("./jobs/expirarPedidos").iniciar();

// Tratamento de erros (ex.: banco fora do ar)
app.use((err, req, res, next) => {
    console.error(err);
    if (req.path.startsWith('/api')) {
        return res.status(500).json({ erro: 'Erro interno do servidor.' });
    }
    res.status(500).send('Erro interno do servidor. Verifique se o MySQL está ligado e os dados em db/database.js estão corretos.');
});

const server = app.listen('5000', function () {
    console.log('Servidor web iniciado em http://localhost:5000');
});