const PessoaFisicaModel = require("../models/PessoaFisicaModel");
const clientesModel = require("../models/clientesModel");

class loginController {

    // GET /login
    loginView(req, res) {

        // quem já está logado vai direto para a Gestão
        if (req.session.funcionario) {
            return res.redirect("/gestao-produtos");
        }

        res.render("login/login", {
            erro: null,
            email: "",
            layout: false
        });
    }

    // POST /login
    async login(req, res) {

        let email = (req.body.email || "").trim();
        let senha = req.body.senha || "";

        if (email == "" || senha == "") {
            return res.render("login/login", {
                erro: "Informe e-mail e senha.",
                email: email,
                layout: false
            });
        }

        let funcionario = new PessoaFisicaModel();
        let logado = await funcionario.autenticar(
            email, senha
        );

        if (logado == null) {
            return res.render("login/login", {
                erro: "E-mail ou senha inválidos.",
                email: email,
                layout: false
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

    // POST /cliente/login  (modal da loja, responde JSON {ok, msg})
    async loginCliente(req, res) {

        let ok = true;
        let msg = "";

        try {
            let email = (req.body.email || "").trim();
            let senha = req.body.senha || "";

            if (email == "" || senha == "") {
                ok = false;
                msg = "Informe e-mail e senha.";
            }
            else {
                let modelo = new clientesModel();
                let existe = await modelo.obterPorEmail(email);

                if (existe == null) {
                    ok = false;
                    msg = "Cliente não cadastrado. Clique em \"Criar conta\" para se cadastrar.";
                }
                else if (existe.ativo != "S") {
                    ok = false;
                    msg = "Este cadastro está inativo. Fale com a GreenGo.";
                }
                else {
                    let cliente = await modelo.autenticar(email, senha);

                    if (cliente == null) {
                        ok = false;
                        msg = "Senha incorreta.";
                    }
                    else {
                        // sessão própria do cliente (não libera a Gestão)
                        req.session.cliente = cliente.paraSessao();
                    }
                }
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao entrar. Tente novamente.";
        }

        res.send({ ok: ok, msg: msg });
    }

    // GET /cliente/logout
    logoutCliente(req, res) {
        // só tira o cliente; não derruba a sessão do funcionário
        delete req.session.cliente;
        res.redirect("/");
    }
}

module.exports = loginController;