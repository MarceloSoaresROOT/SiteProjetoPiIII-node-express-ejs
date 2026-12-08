// -------------------------------------------------
// Middleware de autenticação
// Colocado antes das rotas da área de Gestão:
// só passa quem fez login como funcionário.
// -------------------------------------------------
function autenticar(req, res, next) {

    // já está logado: segue para a rota
    if (req.session.funcionario) {
        return next();
    }

    // Chamadas feitas por fetch (POST com JSON):
    // responde no mesmo formato que as telas
    // já esperam { ok, msg }
    if (req.method != "GET") {
        return res.status(401).send({
            ok: false,
            msg: "Sessão expirada. Faça login novamente."
        });
    }

    // Guarda a página que ele tentou abrir para
    // voltar nela depois do login
    req.session.voltarPara = req.originalUrl;

    res.redirect("/login");
}

function autenticarCliente(req, res, next) {

    // já está logado: segue para a rota
    if (req.session.cliente) {
        return next();
    }

    // Chamadas feitas por fetch (POST com JSON):
    // responde no mesmo formato que as telas
    // já esperam { ok, msg }
    if (req.method != "GET") {
        return res.status(401).send({
            ok: false,
            msg: "Sessão expirada. Faça login novamente."
        });
    }

    // Guarda a página que ele tentou abrir para
    // voltar nela depois do login
    req.session.voltarPara = req.originalUrl;

    res.redirect("/");
}

module.exports = {
    autenticar,
    autenticarCliente
};