const funcionariosModel = require("../models/funcionariosModel");

// Lê os campos enviados pelo fetch (tira os espaços das pontas)
function lerCampos(body) {
    let campos = {};
    let nomes = ["nome", "cpf", "nascimento", "email", "senha",
                 "telefone", "ativo", "matricula", "cargo", "admissao",
                 "cep", "logradouro", "numero", "complemento",
                 "bairro", "cidade", "uf"];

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
// atual = null      -> cadastro: valida todos os campos
// atual = funcionário -> edição: só valida o que o usuário
//                       ALTEROU; o que ficou igual é gravado
//                       como já estava no banco
function validarCampos(c, atual) {
    let hoje = funcionariosModel.formatarData(new Date());
    let cadastrando = atual == null;

    // o campo foi alterado na tela?
    function mudou(campo) {
        if (cadastrando) return true;
        return texto(c[campo]) != texto(atual[campo]);
    }

    if (mudou("nome") && c.nome.length < 3) {
        return "Informe o nome completo.";
    }
    if (mudou("cpf") && c.cpf.length != 14) {
        return "Informe um CPF válido.";
    }
    if (mudou("nascimento") && (c.nascimento == "" ||
        c.nascimento < "1920-01-01" || c.nascimento > hoje)) {
        return "Informe uma data de nascimento válida.";
    }
    if (mudou("email") && c.email.indexOf("@") <= 0) {
        return "Informe um e-mail válido.";
    }
    // senha: obrigatória no cadastro; na edição, em branco
    // mantém a senha atual
    if (cadastrando && c.senha.length < 6) {
        return "A senha deve ter pelo menos 6 caracteres.";
    }
    if (!cadastrando && c.senha != "" && c.senha.length < 6) {
        return "A senha deve ter pelo menos 6 caracteres.";
    }
    if (c.ativo != "S" && c.ativo != "N") {
        return "Informe o status do funcionário.";
    }
    if (mudou("matricula") &&
        !/^[A-Za-z0-9._-]{3,30}$/.test(c.matricula)) {
        return "Informe a matrícula (3 a 30 letras, números, " +
            "ponto, hífen ou _).";
    }
    let cargos = funcionariosModel.listarCargos();
    if (mudou("cargo") && cargos.indexOf(c.cargo) < 0) {
        return "Selecione o cargo.";
    }
    if (mudou("admissao") || mudou("nascimento")) {
        if (c.admissao == "" || c.admissao > hoje) {
            return "Informe a data de admissão (não pode ser futura).";
        }
        if (c.admissao < c.nascimento) {
            return "A admissão não pode ser antes do nascimento.";
        }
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

class funcionariosController {

    // Tela de listagem (views/usuarios/funcionarios/funcionarios.ejs)
    async listarView(req, res) {
        let funcionario = new funcionariosModel();
        let lista = await funcionario.listar();

        // números dos cards do topo da tela
        let ativos = 0;
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].ativo == "S") {
                ativos++;
            }
        }

        res.render('usuarios/funcionarios/funcionarios', {
            lista: lista,
            totalFuncionarios: lista.length,
            funcionariosAtivos: ativos,
            funcionariosInativos: lista.length - ativos,
            cargos: funcionariosModel.listarCargos(),
            hoje: funcionariosModel.formatarData(new Date()),
            idLogado: req.session.funcionario.id_pessoa
        });
    }

    // Dados de um funcionário para preencher o modal de edição
    async obter(req, res) {
        let funcionario = new funcionariosModel();
        funcionario = await funcionario.obter(req.params.id);

        if (funcionario != null) {
            res.send({
                ok: true,
                funcionario: {
                    id_pessoa: funcionario.id_pessoa,
                    nome: funcionario.nome,
                    cpf: funcionario.cpf,
                    nascimento: funcionario.nascimento,
                    email: funcionario.email,
                    telefone: funcionario.telefone,
                    ativo: funcionario.ativo,
                    matricula: funcionario.matricula,
                    cargo: funcionario.cargo,
                    admissao: funcionario.admissao,
                    cep: funcionario.cep,
                    logradouro: funcionario.logradouro,
                    numero: funcionario.numero,
                    complemento: funcionario.complemento,
                    bairro: funcionario.bairro,
                    cidade: funcionario.cidade,
                    uf: funcionario.uf
                }
            });
        }
        else {
            res.send({ ok: false, msg: "Funcionário não encontrado!" });
        }
    }

    // Cadastrar novo funcionário
    async cadastrar(req, res) {
        let c = lerCampos(req.body);

        let erro = validarCampos(c, null);
        if (erro != "") {
            res.send({ ok: false, msg: erro });
            return;
        }

        let funcionario = new funcionariosModel();

        if (await funcionario.existeEmail(c.email, 0)) {
            res.send({ ok: false, msg: "Esse e-mail já está cadastrado!" });
            return;
        }

        if (await funcionario.existeCpf(c.cpf, 0)) {
            res.send({ ok: false, msg: "Esse CPF já está cadastrado!" });
            return;
        }

        if (await funcionario.existeMatricula(c.matricula, 0)) {
            res.send({
                ok: false,
                msg: "Essa matrícula já está cadastrada!"
            });
            return;
        }

        funcionario = new funcionariosModel(0, c.nome, c.cpf,
            c.nascimento, c.email, c.senha, c.telefone || null,
            c.ativo, c.matricula, c.cargo, c.admissao,
            0, c.cep, c.logradouro, c.numero, c.complemento || null,
            c.bairro, c.cidade, c.uf);

        try {
            await funcionario.gravar();
            res.send({
                ok: true,
                msg: "Funcionário cadastrado com sucesso!"
            });
        }
        catch (e) {
            console.log(e);
            res.send({ ok: false, msg: "Erro ao cadastrar funcionário!" });
        }
    }

    // Alterar funcionário existente
    async alterar(req, res) {
        let id = Number(req.body.id);
        let c = lerCampos(req.body);
        let idLogado = req.session.funcionario.id_pessoa;

        if (!(id > 0)) {
            res.send({ ok: false, msg: "Funcionário não informado!" });
            return;
        }

        let funcionario = new funcionariosModel();
        let atual = await funcionario.obter(id);

        if (atual == null) {
            res.send({ ok: false, msg: "Funcionário não encontrado!" });
            return;
        }

        let erro = validarCampos(c, atual);
        if (erro != "") {
            res.send({ ok: false, msg: erro });
            return;
        }

        // o funcionário logado não pode se inativar
        if (id == idLogado && c.ativo == "N") {
            res.send({
                ok: false,
                msg: "Você não pode inativar a sua própria conta!"
            });
            return;
        }

        if (await funcionario.existeEmail(c.email, id)) {
            res.send({
                ok: false,
                msg: "Esse e-mail já é de outra pessoa!"
            });
            return;
        }

        if (await funcionario.existeCpf(c.cpf, id)) {
            res.send({ ok: false, msg: "Esse CPF já é de outra pessoa!" });
            return;
        }

        if (await funcionario.existeMatricula(c.matricula, id)) {
            res.send({
                ok: false,
                msg: "Essa matrícula já é de outro funcionário!"
            });
            return;
        }

        // o id do endereço vem do banco, não da tela
        funcionario = new funcionariosModel(id, c.nome, c.cpf,
            c.nascimento, c.email, c.senha, c.telefone || null,
            c.ativo, c.matricula, c.cargo, c.admissao,
            atual.id_endereco || 0, c.cep, c.logradouro, c.numero,
            c.complemento || null, c.bairro, c.cidade, c.uf);

        try {
            await funcionario.gravar();

            // se alterou os próprios dados, atualiza o nome do menu
            if (id == idLogado) {
                req.session.funcionario.nome = c.nome;
                req.session.funcionario.cargo = c.cargo;
            }

            res.send({
                ok: true,
                msg: "Funcionário alterado com sucesso!"
            });
        }
        catch (e) {
            console.log(e);
            res.send({ ok: false, msg: "Erro ao alterar funcionário!" });
        }
    }

    // Excluir funcionário
    // (bloqueia a própria conta e quem tem compras, descartes,
    //  pedidos ou assinaturas)
    async excluir(req, res) {
        if (req.body.id != null && req.body.id != "") {

            if (req.body.id == req.session.funcionario.id_pessoa) {
                res.send({
                    ok: false,
                    msg: "Você não pode excluir a sua própria conta!"
                });
                return;
            }

            let funcionario = new funcionariosModel();

            let v = await funcionario.contarVinculos(req.body.id);

            if (v.compras > 0 || v.descartes > 0 ||
                v.pedidos > 0 || v.assinaturas > 0) {
                res.send({
                    ok: false,
                    msg: "Não é possível excluir: o funcionário possui " +
                        v.compras + " compra(s), " +
                        v.descartes + " descarte(s), " +
                        v.pedidos + " pedido(s) e " +
                        v.assinaturas + " assinatura(s). " +
                        "Para tirá-lo de uso, edite e mude o status " +
                        "para Inativo."
                });
                return;
            }

            try {
                await funcionario.excluir(req.body.id);
                res.send({
                    ok: true,
                    msg: "Funcionário excluído com sucesso!"
                });
            }
            catch (e) {
                console.log(e);
                res.send({
                    ok: false,
                    msg: "Erro ao excluir funcionário!"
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

module.exports = funcionariosController;
