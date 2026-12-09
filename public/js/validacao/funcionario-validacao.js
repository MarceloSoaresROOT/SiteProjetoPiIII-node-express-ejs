document.addEventListener("DOMContentLoaded", function () {

    // se não for a tela de funcionários, não faz nada
    let form = document.getElementById("formCadastroFuncionario");
    if (!form) return;

    // campoValido, campoInvalido, limparValidacao, limparNumero,
    // textoSemNumero, validarCPFValor e preencherEnderecoCep
    // vêm de /js/validacao/validacoes.js

    let modalFuncionario = new bootstrap.Modal(
        document.getElementById("modalAdicionar"));
    let modalExcluir = new bootstrap.Modal(
        document.getElementById("modalExcluir"));

    let erroForm = document.getElementById("erroAdicionarFuncionario");
    let btnSalvar = document.getElementById("btnSalvarFuncionario");
    let idLogado = document.getElementById("idLogado").value;

    let idParaExcluir = 0;

    // dados do funcionário como vieram do banco (usado na edição
    // para saber o que o usuário alterou)
    let original = null;

    // deixa o valor como texto para comparar (null vira "")
    function texto(valor) {
        return valor != null ? String(valor).trim() : "";
    }

    // ---------- Mensagens ----------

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

    // Recarrega a lista e mostra a mensagem de sucesso depois.
    // A mensagem fica guardada no sessionStorage, porque o
    // reload apaga tudo o que está na tela.
    function recarregarComMensagem(texto) {
        sessionStorage.setItem("msgFuncionarios", texto);
        window.location.reload();
    }

    // Se a página acabou de recarregar com uma mensagem guardada,
    // mostra em cima da tabela e some depois de 5 segundos
    let msgGuardada = sessionStorage.getItem("msgFuncionarios");
    if (msgGuardada != null) {
        sessionStorage.removeItem("msgFuncionarios");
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
        document.getElementById("erroCepFuncionario").textContent = "";
        erroForm.classList.add("d-none");
        btnSalvar.disabled = false;
    }

    // ---------- Cargo antigo ----------
    // Se o funcionário tiver um cargo que não está na lista
    // (cadastro antigo), acrescenta esse cargo no select
    // para não perder o valor ao editar
    function garantirCargoNaLista(cargo) {
        let select = document.getElementById("funCargo");

        // tira o cargo antigo que foi acrescentado antes
        let extra = select.querySelector("option[data-extra]");
        if (extra) {
            extra.remove();
        }

        if (cargo == null || cargo == "") return;

        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].value == cargo) return;
        }

        let opcao = document.createElement("option");
        opcao.value = cargo;
        opcao.textContent = cargo;
        opcao.setAttribute("data-extra", "S");
        select.appendChild(opcao);
    }

    // ---------- CEP: preenche o endereço ao sair do campo ----------
    let funCep = document.getElementById("funCep");
    funCep.addEventListener("blur", function () {
        preencherEnderecoCep("funCep", "funRua", "funBairro",
            "funCidade", "funEstado", "erroCepFuncionario");
    });
    funCep.addEventListener("input", function () {
        document.getElementById("erroCepFuncionario").textContent = "";
        limparValidacao(funCep);
    });

    // ---------- Adicionar ----------
    document.getElementById("btnAdicionar")
        .addEventListener("click", function () {
            form.reset();
            limparTudo();
            garantirCargoNaLista("");
            document.getElementById("idEdicao").value = "";
            original = null;

            // admissão começa com a data de hoje (pode ser alterada)
            let admissao = document.getElementById("funAdmissao");
            admissao.value = admissao.dataset.hoje;

            modoTela(false);
            modalFuncionario.show();
        });

    // muda títulos e campos entre "Adicionar" e "Editar"
    function modoTela(editando) {
        if (editando) {
            document.getElementById("textoTituloModal").textContent =
                "Editar funcionário";
            document.getElementById("textoBtnSalvar").textContent =
                "Salvar alterações";
            document.getElementById("iconeModal").className =
                "bi bi-pencil-square me-1";
            document.getElementById("dicaSenha").classList.remove("d-none");
            document.getElementById("labelSenha").textContent = "Senha";
            document.getElementById("labelSenhaConf").textContent =
                "Confirmar senha";
        }
        else {
            document.getElementById("textoTituloModal").textContent =
                "Adicionar funcionário";
            document.getElementById("textoBtnSalvar").textContent =
                "Adicionar";
            document.getElementById("iconeModal").className =
                "bi bi-plus-circle me-1";
            document.getElementById("dicaSenha").classList.add("d-none");
            document.getElementById("labelSenha").textContent = "Senha *";
            document.getElementById("labelSenhaConf").textContent =
                "Confirmar senha *";
        }
    }

    // ---------- Editar (lápis) ----------
    let btnsEditar = document.querySelectorAll(".btnEditar");
    for (let i = 0; i < btnsEditar.length; i++) {
        btnsEditar[i].addEventListener("click", function () {
            let id = this.dataset.id;

            fetch("/funcionarios/obter/" + id)
            .then(r => {
                return r.json();
            })
            .then(r => {
                if (r.ok) {
                    preencherModal(r.funcionario);
                    modalFuncionario.show();
                }
                else {
                    mostrarMensagemTela(r.msg, false);
                }
            });
        });
    }

    function preencherModal(f) {
        form.reset();
        limparTudo();
        modoTela(true);
        garantirCargoNaLista(f.cargo);

        // guarda os dados originais para comparar ao salvar
        original = f;

        document.getElementById("idEdicao").value = f.id_pessoa;
        document.getElementById("funEmail").value = f.email;
        document.getElementById("funEmailConf").value = f.email;
        document.getElementById("funTelefone").value = f.telefone || "";
        document.getElementById("funNome").value = f.nome;
        document.getElementById("funCpf").value = f.cpf;
        document.getElementById("funNascimento").value = f.nascimento;
        document.getElementById("funMatricula").value = f.matricula;
        document.getElementById("funCargo").value = f.cargo || "";
        document.getElementById("funAdmissao").value = f.admissao;
        document.getElementById("funAtivo").value = f.ativo;
        document.getElementById("funCep").value = f.cep || "";
        document.getElementById("funRua").value = f.logradouro || "";
        document.getElementById("funNumero").value = f.numero || "";
        document.getElementById("funBairro").value = f.bairro || "";
        document.getElementById("funCidade").value = f.cidade || "";
        document.getElementById("funEstado").value = f.uf || "";
        document.getElementById("funComplemento").value =
            f.complemento || "";
    }

    // ---------- Salvar (cadastrar ou alterar) ----------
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

        // Na edição, campo que o usuário NÃO alterou não é validado:
        // ele é gravado como já estava no banco
        function validarSeMudou(campo, chave, condicao) {
            if (mudou(campo, chave)) {
                validar(campo, condicao);
            }
            else {
                limparValidacao(campo);
            }
        }

        // tb_pessoa
        let email = document.getElementById("funEmail");
        let emailConf = document.getElementById("funEmailConf");
        let senha = document.getElementById("funSenha");
        let senhaConf = document.getElementById("funSenhaConf");
        let tel = document.getElementById("funTelefone");
        let ativo = document.getElementById("funAtivo");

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

        // ao editar, senha em branco mantém a senha atual
        if (editando && senha.value == "" && senhaConf.value == "") {
            limparValidacao(senha);
            limparValidacao(senhaConf);
        }
        else {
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

        // o funcionário logado não pode se inativar
        validar(ativo, !(id == idLogado && ativo.value == "N"));

        // tb_pessoa_fisica: dados pessoais
        let nome = document.getElementById("funNome");
        let cpf = document.getElementById("funCpf");
        let nasc = document.getElementById("funNascimento");

        validarSeMudou(nome, "nome", textoSemNumero(nome.value) &&
            nome.value.trim().length >= 3);
        validarSeMudou(cpf, "cpf", validarCPFValor(cpf.value));

        // nascimento entre 1920 e hoje (o max do campo é a data de hoje)
        if (mudou(nasc, "nascimento")) {
            let erroData = document.getElementById("erroDataFun");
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

        // tb_pessoa_fisica: dados do funcionário
        let matricula = document.getElementById("funMatricula");
        let cargo = document.getElementById("funCargo");
        let admissao = document.getElementById("funAdmissao");

        validarSeMudou(matricula, "matricula",
            /^[A-Za-z0-9._-]{3,30}$/.test(matricula.value.trim()));
        validarSeMudou(cargo, "cargo", cargo.value != "");

        // admissão: obrigatória, não futura e depois do nascimento
        if (mudou(admissao, "admissao") || mudou(nasc, "nascimento")) {
            let erroAdmissao = document.getElementById("erroAdmissao");
            if (admissao.value == "") {
                erroAdmissao.textContent = "Informe a data de admissão.";
                validar(admissao, false);
            }
            else if (admissao.value > admissao.max) {
                erroAdmissao.textContent = "A data não pode ser futura.";
                validar(admissao, false);
            }
            else if (nasc.value != "" && admissao.value < nasc.value) {
                erroAdmissao.textContent =
                    "A admissão não pode ser antes do nascimento.";
                validar(admissao, false);
            }
            else {
                validar(admissao, true);
            }
        }
        else {
            limparValidacao(admissao);
        }

        // tb_endereco
        let cep = document.getElementById("funCep");
        let rua = document.getElementById("funRua");
        let numero = document.getElementById("funNumero");
        let bairro = document.getElementById("funBairro");
        let cidade = document.getElementById("funCidade");
        let estado = document.getElementById("funEstado");

        let semEndereco = cep.value == "" && rua.value.trim() == "" &&
            numero.value == "" && bairro.value.trim() == "" &&
            cidade.value.trim() == "" && estado.value == "";

        // tinha endereço no banco?
        let tinhaEndereco = editando && texto(original.cep) != "";

        if (editando && !tinhaEndereco && semEndereco) {
            // funcionário sem endereço continua sem: não valida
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
            email: email.value.trim(),
            senha: senha.value,
            telefone: tel.value,
            ativo: ativo.value,
            nome: nome.value.trim(),
            cpf: cpf.value,
            nascimento: nasc.value,
            matricula: matricula.value.trim(),
            cargo: cargo.value,
            admissao: admissao.value,
            cep: cep.value,
            logradouro: rua.value.trim(),
            numero: numero.value,
            complemento: document.getElementById("funComplemento")
                .value.trim(),
            bairro: bairro.value.trim(),
            cidade: cidade.value.trim(),
            uf: estado.value
        };

        let url = "/funcionarios/cadastrar";
        if (editando) {
            url = "/funcionarios/alterar";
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
                modalFuncionario.hide();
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

    // ---------- Excluir (lixeira) ----------
    let btnsExcluir = document.querySelectorAll(".btnExclusao");
    for (let i = 0; i < btnsExcluir.length; i++) {
        btnsExcluir[i].addEventListener("click", function () {
            idParaExcluir = this.dataset.codigoexclusao;
            document.getElementById("textoModalExcluir").textContent =
                'Deseja realmente excluir o funcionário "' +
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

        fetch("/funcionarios/excluir", {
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

    // ---------- Busca na tabela (nome, CPF, matrícula ou cargo) ----------
    document.getElementById("buscaFuncionario")
        .addEventListener("input", function () {
            let termo = this.value.toLowerCase().trim();
            let linhas = document.querySelectorAll(".linha-funcionario");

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
