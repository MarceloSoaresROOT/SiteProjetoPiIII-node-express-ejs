document.addEventListener("DOMContentLoaded", function () {

    // este arquivo também é carregado em outras telas
    let form = document.getElementById("formClienteCompleto");
    if (!form) return;

    let modalCliente = new bootstrap.Modal(
        document.getElementById("modalAdicionar"));
    let modalExcluir = new bootstrap.Modal(
        document.getElementById("modalExcluir"));

    let erroForm = document.getElementById("erroAdicionarCliente");
    let btnSalvar = document.getElementById("btnSalvarCliente");

    let idParaExcluir = 0;

    // dados do cliente como vieram do banco
    let original = null;

    // deixa o valor como texto para comparar (null vira "")
    function texto(valor) {
        return valor != null ? String(valor).trim() : "";
    }

    // Mensagens

    // erro aparece no topo do modal e a rolagem sobe até ele
    function mostrarErroModal(texto) {
        erroForm.textContent = texto;
        erroForm.classList.remove("d-none");
        form.querySelector(".modal-body").scrollTop = 0;
    }

    // aviso em cima da tabela (verde = sucesso, vermelho = erro)
    function mostrarMensagemTela(texto, sucesso) {
        let msg = document.getElementById("mensagemGestao");
        msg.textContent = texto;
        msg.classList.remove("d-none", "alert-success", "alert-danger");
        if (sucesso) {
            msg.classList.add("alert-success");
        }
        else {
            msg.classList.add("alert-danger");
        }
        msg.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // Recarrega a lista e mostra a mensagem de sucesso depois
    function recarregarComMensagem(texto) {
        sessionStorage.setItem("msgClientes", texto);
        window.location.reload();
    }

    let msgGuardada = sessionStorage.getItem("msgClientes");
    if (msgGuardada != null) {
        sessionStorage.removeItem("msgClientes");
        mostrarMensagemTela(msgGuardada, true);
        setTimeout(function () {
            document.getElementById("mensagemGestao")
                .classList.add("d-none");
        }, 5000);
    }

    function limparTudo() {
        let campos = form.querySelectorAll(".is-valid, .is-invalid");
        for (let i = 0; i < campos.length; i++) {
            limparValidacao(campos[i]);
        }
        document.getElementById("erroCepCliente").textContent = "";
        erroForm.classList.add("d-none");
        btnSalvar.disabled = false;
    }

    // CEP: preenche o endereço ao sair do campo
    let cliCep = document.getElementById("cliCep");
    cliCep.addEventListener("blur", function () {
        preencherEnderecoCep("cliCep", "cliRua", "cliBairro",
            "cliCidade", "cliEstado", "erroCepCliente");
    });
    cliCep.addEventListener("input", function () {
        document.getElementById("erroCepCliente").textContent = "";
        limparValidacao(cliCep);
    });

    // Tipo do cliente: PF (CPF) ou PJ (CNPJ)
    let tipoPF = document.getElementById("cliTipoPF");
    let tipoPJ = document.getElementById("cliTipoPJ");

    function ehPJ() {
        return tipoPJ.checked;
    }

    // mostra os campos de PF ou de PJ
    function trocarTipo() {
        let pj = ehPJ();
        let blocosPF = form.querySelectorAll(".campos-pf");
        let blocosPJ = form.querySelectorAll(".campos-pj");

        for (let i = 0; i < blocosPF.length; i++) {
            blocosPF[i].classList.toggle("d-none", pj);
        }
        for (let i = 0; i < blocosPJ.length; i++) {
            blocosPJ[i].classList.toggle("d-none", !pj);
        }
    }

    tipoPF.addEventListener("change", trocarTipo);
    tipoPJ.addEventListener("change", trocarTipo);

    // Adicionar
    document.getElementById("btnAdicionar")
        .addEventListener("click", function () {
            form.reset();
            limparTudo();
            document.getElementById("idEdicao").value = "";
            original = null;
            tipoPF.checked = true;
            modoTela(false);
            trocarTipo();
            modalCliente.show();
        });

    // muda títulos e campos entre "Adicionar" e "Editar"
    function modoTela(editando) {
        let blocosSenha = form.querySelectorAll(".bloco-senha");
        for (let i = 0; i < blocosSenha.length; i++) {
            blocosSenha[i].classList.toggle("d-none", editando);
        }
        document.getElementById("avisoSenha")
            .classList.toggle("d-none", !editando);

        tipoPF.disabled = editando;
        tipoPJ.disabled = editando;
        document.getElementById("avisoTipo")
            .classList.toggle("d-none", !editando);

        if (editando) {
            document.getElementById("textoTituloModal").textContent =
                "Editar cliente";
            document.getElementById("textoBtnSalvar").textContent =
                "Salvar alterações";
            document.getElementById("iconeModal").className =
                "bi bi-pencil-square me-1";
            // data de cadastro só aparece no cadastro novo
            document.getElementById("blocoDataCadastro")
                .classList.add("d-none");
        }
        else {
            document.getElementById("textoTituloModal").textContent =
                "Adicionar cliente";
            document.getElementById("textoBtnSalvar").textContent =
                "Adicionar";
            document.getElementById("iconeModal").className =
                "bi bi-plus-circle me-1";
            document.getElementById("blocoDataCadastro")
                .classList.remove("d-none");
        }
    }

    // Editar (lápis)
    let btnsEditar = document.querySelectorAll(".btnEditar");
    for (let i = 0; i < btnsEditar.length; i++) {
        btnsEditar[i].addEventListener("click", function () {
            let id = this.dataset.id;

            fetch("/clientes/obter/" + id)
                .then(r => {
                    return r.json();
                })
                .then(r => {
                    if (r.ok) {
                        preencherModal(r.cliente);
                        modalCliente.show();
                    }
                    else {
                        mostrarMensagemTela(r.msg, false);
                    }
                });
        });
    }

    function preencherModal(c) {
        form.reset();
        limparTudo();
        modoTela(true);

        // guarda os dados originais para comparar ao salvar
        original = c;

        if (c.tipo == "PJ") {
            tipoPJ.checked = true;
        }
        else {
            tipoPF.checked = true;
        }
        trocarTipo();

        document.getElementById("idEdicao").value = c.id_pessoa;
        document.getElementById("cliEmail").value = c.email;
        document.getElementById("cliEmailConf").value = c.email;
        document.getElementById("cliTelefone").value = c.telefone || "";
        document.getElementById("cliAtivo").value = c.ativo;
        document.getElementById("cliNome").value = c.nome;
        document.getElementById("cliCpf").value = c.cpf;
        document.getElementById("cliNascimento").value = c.nascimento;
        document.getElementById("cliRazao").value = c.razao_social || "";
        document.getElementById("cliFantasia").value = c.nome_fantasia || "";
        document.getElementById("cliCnpj").value = c.cnpj || "";
        document.getElementById("cliCep").value = c.cep || "";
        document.getElementById("cliRua").value = c.logradouro || "";
        document.getElementById("cliNumero").value = c.numero || "";
        document.getElementById("cliBairro").value = c.bairro || "";
        document.getElementById("cliCidade").value = c.cidade || "";
        document.getElementById("cliEstado").value = c.uf || "";
        document.getElementById("cliComplemento").value =
            c.complemento || "";
    }

    // Salvar (cadastrar ou alterar)
    form.addEventListener("submit", function (e) {
        e.preventDefault();

        let ok = true;
        let id = document.getElementById("idEdicao").value;
        let editando = id != "";

        function validar(campo, condicao) {
            if (condicao) {
                campoValido(campo);
            }
            else {
                campoInvalido(campo);
                ok = false;
            }
        }

        // o campo foi alterado? (no cadastro, tudo conta como alterado)
        function mudou(campo, chave) {
            if (!editando) return true;
            return texto(campo.value) != texto(original[chave]);
        }

        // Na edição, campo que o usuário NÃO alterou não é validado
        function validarSeMudou(campo, chave, condicao) {
            if (mudou(campo, chave)) {
                validar(campo, condicao);
            }
            else {
                limparValidacao(campo);
            }
        }

        // tb_pessoa
        let email = document.getElementById("cliEmail");
        let emailConf = document.getElementById("cliEmailConf");
        let senha = document.getElementById("cliSenha");
        let senhaConf = document.getElementById("cliSenhaConf");
        let tel = document.getElementById("cliTelefone");

        if (mudou(email, "email")) {
            validar(email, email.value.indexOf("@") > 0 &&
                email.value.indexOf(".") > 0);
            validar(emailConf, emailConf.value == email.value &&
                emailConf.value != "");
        }
        else {
            limparValidacao(email);
            limparValidacao(emailConf);
        }

        // senha só no cadastro (na edição o campo nem aparece)
        if (!editando) {
            validar(senha, senha.value.length >= 6);
            validar(senhaConf, senhaConf.value == senha.value &&
                senhaConf.value != "");
        }

        // telefone é opcional
        if (tel.value.trim() != "") {
            let qtd = limparNumero(tel.value).length;
            validarSeMudou(tel, "telefone", qtd == 10 || qtd == 11);
        }
        else {
            limparValidacao(tel);
        }

        // tb_pessoa_fisica (PF) ou tb_pessoa_juridica (PJ)
        let nome = document.getElementById("cliNome");
        let cpf = document.getElementById("cliCpf");
        let nasc = document.getElementById("cliNascimento");
        let razao = document.getElementById("cliRazao");
        let fantasia = document.getElementById("cliFantasia");
        let cnpj = document.getElementById("cliCnpj");

        if (ehPJ()) {
            validarSeMudou(razao, "razao_social",
                razao.value.trim().length >= 3);
            validarSeMudou(cnpj, "cnpj", validarCNPJValor(cnpj.value));
        }
        else {
            validarSeMudou(nome, "nome", textoSemNumero(nome.value) &&
                nome.value.trim().length >= 3);
            validarSeMudou(cpf, "cpf", validarCPFValor(cpf.value));

            // nascimento entre 1920 e hoje (o max do campo é a data de hoje)
            if (mudou(nasc, "nascimento")) {
                let erroData = document.getElementById("erroData");
                if (nasc.value == "") {
                    erroData.textContent = "Informe a data de nascimento.";
                    validar(nasc, false);
                }
                else if (nasc.value < nasc.min) {
                    erroData.textContent =
                        "A data não pode ser menor que 1920.";
                    validar(nasc, false);
                }
                else if (nasc.value > nasc.max) {
                    erroData.textContent = "A data não pode ser futura.";
                    validar(nasc, false);
                }
                else {
                    validar(nasc, true);
                }
            }
            else {
                limparValidacao(nasc);
            }
        }

        // tb_endereco
        let cep = document.getElementById("cliCep");
        let rua = document.getElementById("cliRua");
        let numero = document.getElementById("cliNumero");
        let bairro = document.getElementById("cliBairro");
        let cidade = document.getElementById("cliCidade");
        let estado = document.getElementById("cliEstado");

        let semEndereco = cep.value == "" && rua.value.trim() == "" &&
            numero.value == "" && bairro.value.trim() == "" &&
            cidade.value.trim() == "" && estado.value == "";

        // tinha endereço no banco?
        let tinhaEndereco = editando && texto(original.cep) != "";

        if (editando && !tinhaEndereco && semEndereco) {
            // cliente sem endereço continua sem
            limparValidacao(cep);
            limparValidacao(rua);
            limparValidacao(numero);
            limparValidacao(bairro);
            limparValidacao(cidade);
            limparValidacao(estado);
        }
        else if (!editando || !tinhaEndereco) {
            // endereço novo: todos os obrigatórios são exigidos
            validar(cep, limparNumero(cep.value).length == 8);
            validar(rua, rua.value.trim().length >= 4);
            validar(numero, Number(numero.value) > 0);
            validar(bairro, bairro.value.trim().length >= 3);
            validar(cidade, textoSemNumero(cidade.value) &&
                cidade.value.trim().length >= 3);
            validar(estado, estado.value != "");
        }
        else {
            // endereço que já existia: só valida o que mudou
            validarSeMudou(cep, "cep",
                limparNumero(cep.value).length == 8);
            validarSeMudou(rua, "logradouro",
                rua.value.trim().length >= 4);
            validarSeMudou(numero, "numero", Number(numero.value) > 0);
            validarSeMudou(bairro, "bairro",
                bairro.value.trim().length >= 3);
            validarSeMudou(cidade, "cidade",
                textoSemNumero(cidade.value) &&
                cidade.value.trim().length >= 3);
            validarSeMudou(estado, "uf", estado.value != "");
        }

        if (!ok) {
            mostrarErroModal("Preencha corretamente os campos indicados!");
            return;
        }

        // enviar ao backend com fetch
        let obj = {
            id: id,
            tipo: ehPJ() ? "PJ" : "PF",
            email: email.value.trim(),
            senha: editando ? "" : senha.value,
            telefone: tel.value,
            ativo: document.getElementById("cliAtivo").value,
            nome: nome.value.trim(),
            cpf: cpf.value,
            nascimento: nasc.value,
            razao_social: razao.value.trim(),
            nome_fantasia: fantasia.value.trim(),
            cnpj: cnpj.value,
            cep: cep.value,
            logradouro: rua.value.trim(),
            numero: numero.value,
            complemento: document.getElementById("cliComplemento")
                .value.trim(),
            bairro: bairro.value.trim(),
            cidade: cidade.value.trim(),
            uf: estado.value
        };

        let url = "/clientes/cadastrar";
        if (editando) {
            url = "/clientes/alterar";
        }

        btnSalvar.disabled = true;

        fetch(url, {
            method: "POST",
            body: JSON.stringify(obj),
            headers: {
                "Content-Type": "application/json"
            }
        })
            .then(r => {
                return r.json();
            })
            .then(r => {
                if (r.ok) {
                    // fecha o modal, recarrega a lista e mostra a mensagem
                    modalCliente.hide();
                    recarregarComMensagem(r.msg);
                }
                else {
                    mostrarErroModal(r.msg);
                    btnSalvar.disabled = false;
                }
            })
            .catch(function () {
                mostrarErroModal("Erro de comunicação com o servidor.");
                btnSalvar.disabled = false;
            });
    });

    // Excluir (lixeira)
    let btnsExcluir = document.querySelectorAll(".btnExclusao");
    for (let i = 0; i < btnsExcluir.length; i++) {
        btnsExcluir[i].addEventListener("click", function () {
            idParaExcluir = this.dataset.codigoexclusao;
            document.getElementById("textoModalExcluir").textContent =
                'Deseja realmente excluir o cliente "' +
                this.dataset.nome + '"?';
            modalExcluir.show();
        });
    }

    document.getElementById("confirmarExclusao")
        .addEventListener("click", excluir);

    function excluir() {
        let obj = {
            id: idParaExcluir
        };

        fetch("/clientes/excluir", {
            method: "POST",
            body: JSON.stringify(obj),
            headers: {
                "Content-Type": "application/json"
            }
        })
            .then(r => {
                return r.json();
            })
            .then(r => {
                modalExcluir.hide();
                if (r.ok) {
                    recarregarComMensagem(r.msg);
                }
                else {
                    mostrarMensagemTela(r.msg, false);
                }
            });
    }

    // Busca na tabela (nome, CPF, CNPJ ou e-mail)
    document.getElementById("buscaCliente")
        .addEventListener("input", function () {
            let termo = this.value.toLowerCase().trim();
            let linhas = document.querySelectorAll(".linha-cliente");

            for (let i = 0; i < linhas.length; i++) {
                let texto = linhas[i].textContent.toLowerCase();
                if (texto.indexOf(termo) >= 0) {
                    linhas[i].style.display = "";
                }
                else {
                    linhas[i].style.display = "none";
                }
            }
        });

});
