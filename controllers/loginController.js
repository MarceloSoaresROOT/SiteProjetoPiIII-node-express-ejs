const FuncionarioModel = require("../models/funcionarioModel");

class loginController {

    // GET /login
    loginView(req, res) {

        // quem já está logado vai direto para a Gestão
        if (req.session.funcionario) {
            return res.redirect("/gestao-produtos");
        }

        res.render("login/login", {
            erro: null,
            email: ""
        });
    }

    // POST /login
    async login(req, res) {

        let email = (req.body.email || "").trim();
        let senha = req.body.senha || "";

        if (email == "" || senha == "") {
            return res.render("login/login", {
                erro: "Informe e-mail e senha.",
                email: email
            });
        }

        let funcionario = new FuncionarioModel();
        let logado = await funcionario.autenticar(
            email, senha
        );

        if (logado == null) {
            return res.render("login/login", {
                erro: "E-mail ou senha inválidos.",
                email: email
            });
        }

        // grava o funcionário na sessão
        req.session.funcionario = logado.paraSessao();

        // volta para a página que ele tentou abrir
        let destino = req.session.voltarPara
            || "/gestao-produtos";
        delete req.session.voltarPara;

        res.redirect(destino);
    }

    // GET /logout
    logout(req, res) {
        req.session.destroy(function () {
            res.redirect("/login");
        });
    }
}

module.exports = loginController;
