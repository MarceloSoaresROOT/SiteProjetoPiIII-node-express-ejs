const PessoaFisicaModel = require("../models/PessoaFisicaModel");
const PessoaModel = require("../models/PessoaModel");


class pessoaController {

    async cadastrar(req, res) {

        let ok = true;
        let msg = "";

        try {
            let { nome, cpf, nascimento, email, telefone, senha } = req.body;

            if (nome && cpf && nascimento && email && telefone && senha) {

                let pessoa = new PessoaModel();
                let fisica = new PessoaFisicaModel();

                let emailExiste = await pessoa.emailExiste(email);
                let cpfExiste = await fisica.cpfExiste(cpf);

                if (!emailExiste && !cpfExiste) {

                    // 1) tb_pessoa (devolve o id)
                    pessoa = new PessoaModel(0, email, senha, telefone, 'PF', 'S');
                    let idPessoa = await pessoa.cadastrar();

                    if (idPessoa) {

                        // 2) tb_pessoa_fisica (cliente: matrícula e cargo null)
                        fisica = new PessoaFisicaModel(idPessoa, nome, cpf, nascimento, email, null, null);

                        let gravou = false;
                        try {
                            gravou = await fisica.cadastrar();
                        } catch (erro) {
                            console.log(erro);
                        }

                        if (gravou) {
                            msg = "Conta criada com sucesso!";
                        } else {
                            // desfaz a pessoa para não travar o e-mail numa nova tentativa
                            await pessoa.deletar();
                            ok = false;
                            msg = "Não foi possível criar a conta.";
                        }
                    } else {
                        ok = false;
                        msg = "Não foi possível criar a conta.";
                    }
                } else {
                    ok = false;
                    msg = emailExiste ? "E-mail já cadastrado." : "CPF já cadastrado.";
                }
            } else {
                ok = false;
                msg = "Falta preencher campos.";
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao cadastrar. Tente novamente.";
        }

        res.send({ ok: ok, msg: msg });
    }
}

module.exports = pessoaController;