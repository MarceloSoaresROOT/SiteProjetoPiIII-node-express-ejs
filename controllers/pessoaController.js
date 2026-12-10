const clientesModel = require("../models/clientesModel");
const EnderecoModel = require("../models/enderecoModel");

// Deixa o valor como texto sem espaços nas pontas (null vira "")
function texto(valor) {
    return valor != null ? String(valor).trim() : "";
}

// Data de hoje no formato AAAA-MM-DD
function hoje() {
    return clientesModel.formatarData(new Date());
}

// Confere os dados pessoais (PF) ou da empresa (PJ)
function validarDados(tipo, b) {
    if (tipo == "PJ") {
        if (texto(b.razao_social).length < 3) {
            return "Informe a razão social.";
        }
        if (texto(b.cnpj).length != 18) {
            return "Informe um CNPJ válido.";
        }
    }
    else {
        if (texto(b.nome).length < 3 || texto(b.nome).indexOf(" ") < 0) {
            return "Informe o nome completo.";
        }
        if (texto(b.cpf).length != 14) {
            return "Informe um CPF válido.";
        }
        let nasc = texto(b.nascimento);
        if (nasc == "" || nasc < "1920-01-01" || nasc > hoje()) {
            return "Informe uma data de nascimento válida.";
        }
    }

    if (texto(b.email).indexOf("@") <= 0) {
        return "Informe um e-mail válido.";
    }

    return "";
}

class pessoaController {

    // POST /cadastrar  (Criar conta na loja)
    async cadastrar(req, res) {

        let ok = true;
        let msg = "";

        try {
            let b = req.body;
            let tipo = b.tipo == "PJ" ? "PJ" : "PF";

            msg = validarDados(tipo, b);

            if (msg == "" && texto(b.telefone).length < 14) {
                msg = "Informe o telefone completo.";
            }
            if (msg == "" && String(b.senha || "").length < 6) {
                msg = "A senha deve ter pelo menos 6 caracteres.";
            }

            let modelo = new clientesModel();

            if (msg == "" && await modelo.existeEmail(texto(b.email), 0)) {
                msg = "E-mail já cadastrado.";
            }
            if (msg == "" && tipo == "PF" &&
                await modelo.existeCpf(texto(b.cpf), 0)) {
                msg = "CPF já cadastrado.";
            }
            if (msg == "" && tipo == "PJ" &&
                await modelo.existeCnpj(texto(b.cnpj), 0)) {
                msg = "CNPJ já cadastrado.";
            }

            if (msg != "") {
                ok = false;
            }
            else {
                // endereço fica em branco: é pedido na entrega ou no "Meu perfil"
                let cliente = new clientesModel(
                    0, texto(b.nome), texto(b.cpf), texto(b.nascimento),
                    texto(b.email), String(b.senha), texto(b.telefone),
                    "S", 0, "", "", "", "", "", "", "",
                    tipo, texto(b.razao_social),
                    texto(b.nome_fantasia), texto(b.cnpj));

                await cliente.gravar();
                msg = "Conta criada com sucesso!";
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

        try {
            let idPessoa = req.session.cliente.id_pessoa;

            // dados do cliente (PF ou PJ)
            let cliente = await new clientesModel().obter(idPessoa);

            if (cliente == null) {
                delete req.session.cliente;
                return res.redirect("/");
            }

            // endereços
            let enderecos = await new EnderecoModel().listarPorPessoa(idPessoa);

            // objeto simples, com as datas já formatadas, para o EJS só exibir
            let perfil = {
                tipo: cliente.tipo,
                primeiroNome: cliente.nome ? cliente.nome.split(" ")[0] : "",
                nome: cliente.nome,
                cpf: cliente.cpf,
                nascimento: cliente.nascimento,
                nascimentoBr: cliente.nascimento
                    ? cliente.nascimento.split("-").reverse().join("/")
                    : "",
                razao_social: cliente.razao_social,
                nome_fantasia: cliente.nome_fantasia,
                cnpj: cliente.cnpj,
                email: cliente.email,
                telefone: cliente.telefone || ""
            };

            res.render("perfil/perfil", {
                perfil: perfil,
                enderecos: enderecos,
                hoje: hoje(),
                layout: "layoutLoja"
            });
        } catch (erro) {
            console.log(erro);
            res.redirect("/");
        }
    }

    // POST /perfil/dados  (o cliente altera os próprios dados)
    async alterarDados(req, res) {

        let ok = true;
        let msg = "";

        try {
            let idPessoa = req.session.cliente.id_pessoa;
            let modelo = new clientesModel();
            let atual = await modelo.obter(idPessoa);
            let b = req.body;

            if (atual == null) {
                ok = false;
                msg = "Cadastro não encontrado.";
            }
            else {
                // o tipo (PF/PJ) vem do banco, não da tela
                msg = validarDados(atual.tipo, b);

                if (msg == "" && texto(b.telefone) != "" &&
                    texto(b.telefone).length < 14) {
                    msg = "Telefone incompleto.";
                }
                if (msg == "" &&
                    await modelo.existeEmail(texto(b.email), idPessoa)) {
                    msg = "Esse e-mail já é de outra pessoa.";
                }
                if (msg == "" && atual.tipo == "PF" &&
                    await modelo.existeCpf(texto(b.cpf), idPessoa)) {
                    msg = "Esse CPF já é de outra pessoa.";
                }
                if (msg == "" && atual.tipo == "PJ" &&
                    await modelo.existeCnpj(texto(b.cnpj), idPessoa)) {
                    msg = "Esse CNPJ já é de outra empresa.";
                }

                if (msg != "") {
                    ok = false;
                }
                else {
                    // endereço em branco = não mexe no endereço
                    let cliente = new clientesModel(
                        idPessoa, texto(b.nome), texto(b.cpf),
                        texto(b.nascimento), texto(b.email), "",
                        texto(b.telefone) || null, atual.ativo,
                        atual.id_endereco || 0, "", "", "", "", "", "", "",
                        atual.tipo, texto(b.razao_social),
                        texto(b.nome_fantasia), texto(b.cnpj));

                    await cliente.gravar();

                    // atualiza o nome mostrado no menu
                    let novo = await modelo.obter(idPessoa);
                    req.session.cliente = novo.paraSessao();

                    msg = "Dados alterados com sucesso!";
                }
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao alterar os dados.";
        }

        res.send({ ok: ok, msg: msg });
    }

    // POST /perfil/endereco  (cadastra ou altera um endereço)
    async salvarEndereco(req, res) {

        let ok = true;
        let msg = "";

        try {
            let idPessoa = req.session.cliente.id_pessoa;
            let b = req.body;
            let id = Number(b.id_endereco) || 0;

            if (texto(b.cep).length != 9) msg = "Informe o CEP completo.";
            else if (texto(b.logradouro) == "") msg = "Informe o endereço.";
            else if (texto(b.numero) == "") msg = "Informe o número.";
            else if (texto(b.bairro) == "") msg = "Informe o bairro.";
            else if (texto(b.cidade) == "") msg = "Informe a cidade.";
            else if (texto(b.uf).length != 2) msg = "Selecione o estado.";

            if (msg != "") {
                ok = false;
            }
            else {
                let lista = await new EnderecoModel().listarPorPessoa(idPessoa);

                // o primeiro endereço da pessoa é o principal
                let principal = lista.length == 0 ? "S" : "N";

                let end = new EnderecoModel(
                    id, idPessoa, texto(b.cep), texto(b.logradouro),
                    texto(b.numero), texto(b.complemento) || null,
                    texto(b.bairro), texto(b.cidade), texto(b.uf),
                    principal);

                if (id > 0) {
                    ok = await end.alterar();
                    msg = ok ? "Endereço alterado com sucesso!"
                        : "Endereço não encontrado.";
                }
                else {
                    ok = await end.cadastrar();
                    msg = ok ? "Endereço cadastrado com sucesso!"
                        : "Não foi possível cadastrar o endereço.";
                }
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao salvar o endereço.";
        }

        res.send({ ok: ok, msg: msg });
    }

    // POST /perfil/senha  (só o próprio cliente troca a senha)
    async alterarSenha(req, res) {

        let ok = true;
        let msg = "";

        try {
            let idPessoa = req.session.cliente.id_pessoa;
            let atual = String(req.body.senhaAtual || "");
            let nova = String(req.body.senhaNova || "");
            let conf = String(req.body.senhaConf || "");

            if (atual == "") {
                msg = "Informe a senha atual.";
            }
            else if (nova.length < 6) {
                msg = "A nova senha deve ter pelo menos 6 caracteres.";
            }
            else if (nova != conf) {
                msg = "A confirmação não confere com a nova senha.";
            }

            if (msg != "") {
                ok = false;
            }
            else {
                ok = await new clientesModel().alterarSenha(
                    idPessoa, atual, nova);
                msg = ok ? "Senha alterada com sucesso!"
                    : "Senha atual incorreta.";
            }
        } catch (erro) {
            console.log(erro);
            ok = false;
            msg = "Erro ao alterar a senha.";
        }

        res.send({ ok: ok, msg: msg });
    }
}

module.exports = pessoaController;
