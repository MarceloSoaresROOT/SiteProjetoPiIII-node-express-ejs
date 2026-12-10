const clientesModel = require("../models/clientesModel");

// Lê os campos enviados pelo fetch (tira os espaços das pontas)
function lerCampos(body) {
    let campos = {};
    let nomes = ["tipo", "nome", "cpf", "nascimento", "razao_social",
        "nome_fantasia", "cnpj", "email", "senha",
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

// Confere os campos
function validarCampos(c, atual) {
    let hoje = clientesModel.formatarData(new Date());
    let cadastrando = atual == null;

    // o campo foi alterado na tela?
    function mudou(campo) {
        if (cadastrando) return true;
        return texto(c[campo]) != texto(atual[campo]);
    }

    if (c.tipo == "PJ") {
        if (mudou("razao_social") && c.razao_social.length < 3) {
            return "Informe a razão social.";
        }
        if (mudou("cnpj") && c.cnpj.length != 18) {
            return "Informe um CNPJ válido.";
        }
    }
    else {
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
    }
    if (mudou("email") && c.email.indexOf("@") <= 0) {
        return "Informe um e-mail válido.";
    }
    // senha: só no cadastro
    if (cadastrando && c.senha.length < 6) {
        return "A senha deve ter pelo menos 6 caracteres.";
    }
    if (c.ativo != "S" && c.ativo != "N") {
        return "Informe o status do cliente.";
    }

    // endereço
    let semEndereco = c.cep == "" && c.logradouro == "" &&
        c.numero == "" && c.bairro == "" && c.cidade == "" &&
        c.uf == "";

    // edição de quem não tinha endereço e continuou sem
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

class clientesController {

    // Tela de listagem (views/usuarios/clientes/cadastro-clientes.ejs)
    async listarView(req, res) {
        let cliente = new clientesModel();
        let lista = await cliente.listar();

        // números dos cards do topo da tela
        let ativos = 0;
        for (let i = 0; i < lista.length; i++) {
            if (lista[i].ativo == "S") {
                ativos++;
            }
        }

        res.render('usuarios/clientes/cadastro-clientes', {
            lista: lista,
            totalClientes: lista.length,
            clientesAtivos: ativos,
            clientesInativos: lista.length - ativos,
            hoje: clientesModel.formatarData(new Date())
        });
    }

    // Dados de um cliente para preencher o modal de edição
    async obter(req, res) {
        let cliente = new clientesModel();
        cliente = await cliente.obter(req.params.id);

        if (cliente != null) {
            res.send({
                ok: true,
                cliente: {
                    id_pessoa: cliente.id_pessoa,
                    tipo: cliente.tipo,
                    nome: cliente.nome,
                    razao_social: cliente.razao_social,
                    nome_fantasia: cliente.nome_fantasia,
                    cnpj: cliente.cnpj,
                    cpf: cliente.cpf,
                    nascimento: cliente.nascimento,
                    email: cliente.email,
                    telefone: cliente.telefone,
                    ativo: cliente.ativo,
                    id_endereco: cliente.id_endereco,
                    cep: cliente.cep,
                    logradouro: cliente.logradouro,
                    numero: cliente.numero,
                    complemento: cliente.complemento,
                    bairro: cliente.bairro,
                    cidade: cliente.cidade,
                    uf: cliente.uf
                }
            });
        }
        else {
            res.send({ ok: false, msg: "Cliente não encontrado!" });
        }
    }

    // Cadastrar novo cliente
    async cadastrar(req, res) {
        let c = lerCampos(req.body);
        if (c.tipo != "PJ") c.tipo = "PF";

        let erro = validarCampos(c, null);
        if (erro != "") {
            res.send({ ok: false, msg: erro });
            return;
        }

        let cliente = new clientesModel();

        if (await cliente.existeEmail(c.email, 0)) {
            res.send({ ok: false, msg: "Esse e-mail já está cadastrado!" });
            return;
        }

        if (c.tipo == "PF" && await cliente.existeCpf(c.cpf, 0)) {
            res.send({ ok: false, msg: "Esse CPF já está cadastrado!" });
            return;
        }

        if (c.tipo == "PJ" && await cliente.existeCnpj(c.cnpj, 0)) {
            res.send({ ok: false, msg: "Esse CNPJ já está cadastrado!" });
            return;
        }

        cliente = new clientesModel(0, c.nome, c.cpf, c.nascimento,
            c.email, c.senha, c.telefone || null, c.ativo,
            0, c.cep, c.logradouro, c.numero, c.complemento || null,
            c.bairro, c.cidade, c.uf,
            c.tipo, c.razao_social, c.nome_fantasia, c.cnpj);

        try {
            await cliente.gravar();
            res.send({
                ok: true,
                msg: "Cliente cadastrado com sucesso!"
            });
        }
        catch (e) {
            console.log(e);
            res.send({ ok: false, msg: "Erro ao cadastrar cliente!" });
        }
    }

    // Alterar cliente existente
    async alterar(req, res) {
        let id = Number(req.body.id);
        let c = lerCampos(req.body);

        if (!(id > 0)) {
            res.send({ ok: false, msg: "Cliente não informado!" });
            return;
        }

        let cliente = new clientesModel();
        let atual = await cliente.obter(id);

        if (atual == null) {
            res.send({ ok: false, msg: "Cliente não encontrado!" });
            return;
        }

        // o tipo (PF/PJ) vem do banco: não muda na edição
        c.tipo = atual.tipo;

        let erro = validarCampos(c, atual);
        if (erro != "") {
            res.send({ ok: false, msg: erro });
            return;
        }

        if (await cliente.existeEmail(c.email, id)) {
            res.send({
                ok: false,
                msg: "Esse e-mail já é de outra pessoa!"
            });
            return;
        }

        if (c.tipo == "PF" && await cliente.existeCpf(c.cpf, id)) {
            res.send({ ok: false, msg: "Esse CPF já é de outra pessoa!" });
            return;
        }

        if (c.tipo == "PJ" && await cliente.existeCnpj(c.cnpj, id)) {
            res.send({ ok: false, msg: "Esse CNPJ já é de outra empresa!" });
            return;
        }

        // o id do endereço vem do banco, não da tela
        cliente = new clientesModel(id, c.nome, c.cpf, c.nascimento,
            c.email, "", c.telefone || null, c.ativo,
            atual.id_endereco || 0, c.cep, c.logradouro, c.numero,
            c.complemento || null, c.bairro, c.cidade, c.uf,
            c.tipo, c.razao_social, c.nome_fantasia, c.cnpj);

        try {
            await cliente.gravar();
            res.send({ ok: true, msg: "Cliente alterado com sucesso!" });
        }
        catch (e) {
            console.log(e);
            res.send({ ok: false, msg: "Erro ao alterar cliente!" });
        }
    }

    // Excluir cliente (bloqueia se tiver pedidos ou assinaturas)
    async excluir(req, res) {
        if (req.body.id != null && req.body.id != "") {
            let cliente = new clientesModel();

            let vinculos = await cliente.contarVinculos(req.body.id);

            if (vinculos.pedidos > 0 || vinculos.assinaturas > 0) {
                res.send({
                    ok: false,
                    msg: "Não é possível excluir: o cliente possui " +
                        vinculos.pedidos + " pedido(s) e " +
                        vinculos.assinaturas + " assinatura(s). " +
                        "Para tirá-lo de uso, edite e mude o status " +
                        "para Inativo."
                });
                return;
            }

            try {
                await cliente.excluir(req.body.id);
                res.send({
                    ok: true,
                    msg: "Cliente excluído com sucesso!"
                });
            }
            catch (e) {
                console.log(e);
                res.send({ ok: false, msg: "Erro ao excluir cliente!" });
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

module.exports = clientesController;
