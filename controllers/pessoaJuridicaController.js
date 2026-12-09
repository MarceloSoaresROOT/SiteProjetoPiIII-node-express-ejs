const PessoaJuridicaModel = require("../models/PessoaJuridicaModel");

// Lê os campos enviados pelo fetch (tira os espaços das pontas)
function lerCampos(body) {
    let campos = {};
    let nomes = ["razao_social", "nome_fantasia", "cnpj", "email",
                 "telefone", "ativo", "cep", "logradouro", "numero",
                 "complemento", "bairro", "cidade", "uf"];

    for (let i = 0; i < nomes.length; i++) {
        let valor = body[nomes[i]];
        campos[nomes[i]] = valor != null ? String(valor).trim() : "";
    }

    return campos;
}

// Deixa o valor como texto para comparar (null vira "")
function texto(valor) {
    return valor != null ? String(valor).trim() : "";
}

// Confere os campos.
// Devolve "" se estiver tudo certo ou a mensagem de erro.
//
// atual = null       -> cadastro: valida todos os campos
// atual = fornecedor -> edição: só valida o que o usuário
//                       ALTEROU; o que ficou igual é gravado
//                       como já estava no banco
function validarCampos(c, atual) {
    let cadastrando = atual == null;

    // o campo foi alterado na tela?
    function mudou(campo) {
        if (cadastrando) return true;
        return texto(c[campo]) != texto(atual[campo]);
    }

    if (mudou("razao_social") && c.razao_social.length < 3) {
        return "Informe a razão social.";
    }
    if (mudou("nome_fantasia") && c.nome_fantasia.length < 3) {
        return "Informe o nome fantasia.";
    }
    if (mudou("cnpj") && c.cnpj.length != 18) {
        return "Informe um CNPJ válido.";
    }
    if (mudou("email") && c.email.indexOf("@") <= 0) {
        return "Informe um e-mail válido.";
    }
    let qtdTel = c.telefone.replace(/\D/g, "").length;
    if (mudou("telefone") && qtdTel != 10 && qtdTel != 11) {
        return "Informe o telefone com DDD.";
    }
    if (c.ativo != "S" && c.ativo != "N") {
        return "Informe o status do fornecedor.";
    }

    // ----- endereço -----
    let semEndereco = c.cep == "" && c.logradouro == "" &&
        c.numero == "" && c.bairro == "" && c.cidade == "" &&
        c.uf == "";

    // edição de quem não tinha endereço e continuou sem: tudo certo
    if (!cadastrando && !atual.id_endereco && semEndereco) {
        return "";
    }

    // endereço novo: todos os campos obrigatórios são exigidos
    let enderecoNovo = cadastrando || !atual.id_endereco;

    if ((enderecoNovo || mudou("cep")) && c.cep.length != 9) {
        return "Informe o CEP completo.";
    }
    if ((enderecoNovo || mudou("logradouro")) && c.logradouro == "") {
        return "Informe o endereço.";
    }
    if ((enderecoNovo || mudou("numero")) && c.numero == "") {
        return "Informe o número do endereço.";
    }
    if ((enderecoNovo || mudou("bairro")) && c.bairro == "") {
        return "Informe o bairro.";
    }
    if ((enderecoNovo || mudou("cidade")) && c.cidade == "") {
        return "Informe a cidade.";
    }
    if ((enderecoNovo || mudou("uf")) && c.uf.length != 2) {
        return "Selecione o estado.";
    }

    return "";
}

class pessoaJuridicaController {

    // Tela de listagem
    // (views/usuarios/fornecedor/cadastro-fornecedores.ejs)
    async listarView(req, res) {
        let fornecedor = new PessoaJuridicaModel();
        let lista = await fornecedor.listar();

        // números dos cards do topo da tela
        let ativos = 0;
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].ativo == "S") {
                ativos++;
            }
        }

        res.render('usuarios/fornecedor/cadastro-fornecedores', {
            lista: lista,
            totalFornecedores: lista.length,
            fornecedoresAtivos: ativos,
            fornecedoresInativos: lista.length - ativos,
            hoje: PessoaJuridicaModel.dataHoje()
        });
    }

    // Dados de um fornecedor para preencher o modal de edição
    async obter(req, res) {
        let fornecedor = new PessoaJuridicaModel();
        fornecedor = await fornecedor.obter(req.params.id);

        if (fornecedor != null) {
            res.send({
                ok: true,
                fornecedor: {
                    id_pessoa: fornecedor.id_pessoa,
                    razao_social: fornecedor.razao_social,
                    nome_fantasia: fornecedor.nome_fantasia,
                    cnpj: fornecedor.cnpj,
                    email: fornecedor.email,
                    telefone: fornecedor.telefone,
                    ativo: fornecedor.ativo,
                    id_endereco: fornecedor.id_endereco,
                    cep: fornecedor.cep,
                    logradouro: fornecedor.logradouro,
                    numero: fornecedor.numero,
                    complemento: fornecedor.complemento,
                    bairro: fornecedor.bairro,
                    cidade: fornecedor.cidade,
                    uf: fornecedor.uf
                }
            });
        }
        else {
            res.send({ ok: false, msg: "Fornecedor não encontrado!" });
        }
    }

    // Cadastrar novo fornecedor
    async cadastrar(req, res) {
        let c = lerCampos(req.body);

        let erro = validarCampos(c, null);
        if (erro != "") {
            res.send({ ok: false, msg: erro });
            return;
        }

        let fornecedor = new PessoaJuridicaModel();

        if (await fornecedor.existeEmail(c.email, 0)) {
            res.send({ ok: false, msg: "Esse e-mail já está cadastrado!" });
            return;
        }

        if (await fornecedor.existeCnpj(c.cnpj, 0)) {
            res.send({ ok: false, msg: "Esse CNPJ já está cadastrado!" });
            return;
        }

        fornecedor = new PessoaJuridicaModel(0, c.razao_social,
            c.nome_fantasia, c.cnpj, c.email, c.telefone, c.ativo,
            0, c.cep, c.logradouro, c.numero, c.complemento || null,
            c.bairro, c.cidade, c.uf);

        try {
            await fornecedor.gravar();
            res.send({
                ok: true,
                msg: "Fornecedor cadastrado com sucesso!"
            });
        }
        catch (e) {
            console.log(e);
            res.send({ ok: false, msg: "Erro ao cadastrar fornecedor!" });
        }
    }

    // Alterar fornecedor existente
    async alterar(req, res) {
        let id = Number(req.body.id);
        let c = lerCampos(req.body);

        if (!(id > 0)) {
            res.send({ ok: false, msg: "Fornecedor não informado!" });
            return;
        }

        let fornecedor = new PessoaJuridicaModel();
        let atual = await fornecedor.obter(id);

        if (atual == null) {
            res.send({ ok: false, msg: "Fornecedor não encontrado!" });
            return;
        }

        let erro = validarCampos(c, atual);
        if (erro != "") {
            res.send({ ok: false, msg: erro });
            return;
        }

        if (await fornecedor.existeEmail(c.email, id)) {
            res.send({
                ok: false,
                msg: "Esse e-mail já é de outra pessoa!"
            });
            return;
        }

        if (await fornecedor.existeCnpj(c.cnpj, id)) {
            res.send({
                ok: false,
                msg: "Esse CNPJ já é de outro fornecedor!"
            });
            return;
        }

        // o id do endereço vem do banco, não da tela
        fornecedor = new PessoaJuridicaModel(id, c.razao_social,
            c.nome_fantasia, c.cnpj, c.email, c.telefone, c.ativo,
            atual.id_endereco || 0, c.cep, c.logradouro, c.numero,
            c.complemento || null, c.bairro, c.cidade, c.uf);

        try {
            await fornecedor.gravar();
            res.send({
                ok: true,
                msg: "Fornecedor alterado com sucesso!"
            });
        }
        catch (e) {
            console.log(e);
            res.send({ ok: false, msg: "Erro ao alterar fornecedor!" });
        }
    }

    // Excluir fornecedor (bloqueia se tiver compras)
    async excluir(req, res) {
        if (req.body.id != null && req.body.id != "") {
            let fornecedor = new PessoaJuridicaModel();

            let qtd = await fornecedor.contarCompras(req.body.id);

            if (qtd > 0) {
                res.send({
                    ok: false,
                    msg: "Não é possível excluir: o fornecedor possui " +
                        qtd + " compra(s) registrada(s). " +
                        "Para tirá-lo de uso, edite e mude o status " +
                        "para Inativo."
                });
                return;
            }

            try {
                await fornecedor.excluir(req.body.id);
                res.send({
                    ok: true,
                    msg: "Fornecedor excluído com sucesso!"
                });
            }
            catch (e) {
                console.log(e);
                res.send({
                    ok: false,
                    msg: "Erro ao excluir fornecedor!"
                });
            }
        }
        else {
            res.send({
                ok: false,
                msg: "O id para exclusão não foi enviado!"
            });
        }
    }
}

module.exports = pessoaJuridicaController;
