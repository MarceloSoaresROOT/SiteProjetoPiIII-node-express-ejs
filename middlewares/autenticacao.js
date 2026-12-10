// Middleware de autenticação
function autenticar(req, res, next) {

    // já está logado: segue para a rota
    if (req.session.funcionario) {
        return next();
    }

    // Chamadas feitas por fetch (POST com JSON)
    if (req.method != "GET") {
        return res.status(401).send({
            ok: false,
            msg: "Sessão expirada. Faça login novamente."
        });
    }

    // Guarda a página que ele tentou abrir para voltar nela depois do login
    req.session.voltarPara = req.originalUrl;

    res.redirect("/login");
}

function autenticarCliente(req, res, next) {

    // já está logado: segue para a rota
    if (req.session.cliente) {
        return next();
    }

    // Chamadas feitas por fetch (POST com JSON)
    if (req.method != "GET") {
        return res.status(401).send({
            ok: false,
            msg: "Sessão expirada. Faça login novamente."
        });
    }

    // Guarda a página que ele tentou abrir para voltar nela depois do login
    req.session.voltarPara = req.originalUrl;

    res.redirect("/");
}

module.exports = {
    autenticar,
    autenticarCliente
};