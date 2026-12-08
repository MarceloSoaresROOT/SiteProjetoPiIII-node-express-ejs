const PessoaFisicaModel = require("../models/PessoaFisicaModel");
const PessoaModel = require("../models/PessoaModel");
const EnderecoModel = require("../models/EnderecoModel");
// const DevolucaoModel = require("../models/DevolucaoModel");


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

    // GET /perfil
    async perfil(req, res) {

        // só entra quem está logado como cliente
        if (!req.session.cliente) {
            return res.redirect("/");
        }

        try {
            let idPessoa = req.session.cliente.id_pessoa;

            // aba 1: dados pessoais (inner join tb_pessoa + tb_pessoa_fisica)
            let pessoa = await new PessoaFisicaModel().buscarPerfil(idPessoa);

            if (pessoa == null) {
                delete req.session.cliente;
                return res.redirect("/");
            }

            // aba 2: endereços
            let enderecos = await new EnderecoModel().listarPorPessoa(idPessoa);

            // aba 3: devoluções
            // let devolucoes = await new DevolucaoModel().listarPorPessoa(idPessoa);

            // objetos simples, com as datas já formatadas, para o EJS só exibir
            let perfil = {
                primeiroNome: pessoa.nome ? pessoa.nome.split(" ")[0] : "",
                nome: pessoa.nome,
                cpf: pessoa.cpf,
                email: pessoa.email,
                telefone: pessoa.telefone || "",
                nascimento: pessoa.nascimento
                    ? new Date(pessoa.nascimento).toLocaleDateString("pt-BR")
                    : ""
            };

            // let listaDevolucoes = [];
            // for (let i = 0; i < devolucoes.length; i++) {
            //     listaDevolucoes.push({
            //         id_devolucao: devolucoes[i].id_devolucao,
            //         id_pedido: devolucoes[i].id_pedido,
            //         data: devolucoes[i].data_devolucao
            //             ? new Date(devolucoes[i].data_devolucao).toLocaleString("pt-BR")
            //             : "",
            //         motivo: devolucoes[i].motivo || "",
            //         status: devolucoes[i].status,
            //         itens: devolucoes[i].itens
            //     });
            // }

            res.render("perfil/perfil", {
                perfil: perfil,
                enderecos: enderecos,
                // devolucoes: listaDevolucoes
            });
        } catch (erro) {
            console.log(erro);
            res.redirect("/");
        }
    }
}

module.exports = pessoaController;
