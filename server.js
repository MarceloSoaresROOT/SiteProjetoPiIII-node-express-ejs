const express = require("express");
const path = require("path");
const session = require("express-session");
const autenticar = require("./middlewares/autenticacao");
const app = express();

// Configurações do EJS
app.set("view engine", "ejs");
app.set('views', path.join(__dirname, 'views'));

// Arquivos estáticos (css, js, imagens)
app.use(express.static(path.join(__dirname, 'public')));

// Lê JSON enviado pelo front-end (fetch)
app.use(express.json());

// Lê formulários HTML comuns (ex.: tela de login)
app.use(express.urlencoded({ extended: true }));

// Sessão: guarda o funcionário logado
app.use(session({
    secret: "greengo-pi3-2026",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2 } // 2 horas
}));

// Deixa o funcionário logado disponível em TODAS
// as views (ex.: nome e botão Sair no menu)
app.use(function (req, res, next) {
    res.locals.funcionarioLogado =
        req.session.funcionario || null;
    next();
});

// Rotas públicas
// server.use("/api", require("./routes/apirouter"));
app.use("/", require("./routes/loginRoute"));
app.use("/", require("./routes/hortifrutirouter"));
app.use("/pedidos",require("./routes/pedidoRoute"))

// Rotas da Gestão: só para funcionário logado
app.use("/clientes", autenticar,
    require("./routes/clientesRoute"));
app.use("/fornecedores", autenticar,
    require("./routes/pessoaJuridicaRoute"));
app.use("/produtos", autenticar,
    require("./routes/produtosRoute"));
app.use("/marcas", autenticar,
    require("./routes/marcasRoute"));
app.use("/categorias", autenticar,
    require("./routes/categoriaRoute"));
app.use("/funcionarios", autenticar,
    require("./routes/pessoaFisicaRoute"));
app.use("/compras", autenticar,
    require("./routes/compraRoute"));
app.use("/promocoes", autenticar,
    require("./routes/promocaoRoute"));
app.use("/descartes", autenticar,
    require("./routes/descarteRoute"));
app.use("/relatorios", autenticar,
    require("./routes/relatorioRoute"));
app.use('/contas-receber', autenticar, require("./routes/contasReceberRoute"));
require("./jobs/expirarPedidos").iniciar();






// Tratamento de erros (ex.: banco fora do ar)
app.use((err, req, res, next) => {
    console.error(err);
    if (req.path.startsWith('/api')) {
        return res.status(500).json({ erro: 'Erro interno do servidor.' });
    }
    res.status(500).send('Erro interno do servidor. Verifique se o MySQL está ligado e a senha em db/config.js está correta.');
});

// Cria o banco/tabelas automaticamente (se precisar) e só então liga o site
const server = app.listen('5000', function() {
    console.log('Servidor web iniciado');
});