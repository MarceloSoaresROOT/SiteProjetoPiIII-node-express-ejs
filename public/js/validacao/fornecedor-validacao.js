document.addEventListener("DOMContentLoaded", function () {

    // se não for a tela de fornecedores, não faz nada
    let form = document.getElementById("formCadastroFornecedor");
    if (!form) return;

    // campoValido, campoInvalido, limparValidacao, limparNumero,
    // textoSemNumero, validarCNPJValor e preencherEnderecoCep
    // vêm de /js/validacao/validacoes.js

    let modalFornecedor = new bootstrap.Modal(
        document.getElementById("modalAdicionar"));
    let modalExcluir = new bootstrap.Modal(
        document.getElementById("modalExcluir"));

    let erroForm = document.getElementById("erroAdicionarFornecedor");
    let btnSalvar = document.getElementById("btnSalvarFornecedor");

    let idParaExcluir = 0;

    // dados do fornecedor como vieram do banco (usado na edição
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
        sessionStorage.setItem("msgFornecedores", texto);
        window.location.reload();
    }

    // Se a página acabou de recarregar com uma mensagem guardada,
    // mostra em cima da tabela e some depois de 5 segundos
    let msgGuardada = sessionStorage.getItem("msgFornecedores");
    if (msgGuardada != null) {
        sessionStorage.removeItem("msgFornecedores");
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
        document.getElementById("erroCepFornecedor").textContent = "";
        erroForm.classList.add("d-none");
        btnSalvar.disabled = false;
    }

    // ---------- CEP: preenche o endereço ao sair do campo ----------
    let forCep = document.getElementById("forCep");
    forCep.addEventListener("blur", function () {
        preencherEnderecoCep("forCep", "forRua", "forBairro",
            "forCidade", "forEstado", "erroCepFornecedor");
    });
    forCep.addEventListener("input", function () {
        document.getElementById("erroCepFornecedor").textContent = "";
        limparValidacao(forCep);
    });

    // ---------- Adicionar ----------
    document.getElementById("btnAdicionar")
        .addEventListener("click", function () {
            form.reset();
            limparTudo();
            document.getElementById("idEdicao").value = "";
            original = null;
            modoTela(false);
            modalFornecedor.show();
        });

    // muda títulos e campos entre "Adicionar" e "Editar"
    function modoTela(editando) {
        if (editando) {
            document.getElementById("textoTituloModal").textContent =
                "Editar fornecedor";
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
                "Adicionar fornecedor";
            document.getElementById("textoBtnSalvar").textContent =
                "Adicionar";
            document.getElementById("iconeModal").className =
                "bi bi-plus-circle me-1";
            document.getElementById("blocoDataCadastro")
                .classList.remove("d-none");
        }
    }

    // ---------- Editar (lápis) ----------
    let btnsEditar = document.querySelectorAll(".btnEditar");
    for (let i = 0; i < btnsEditar.length; i++) {
        btnsEditar[i].addEventListener("click", function () {
            let id = this.dataset.id;

            fetch("/fornecedores/obter/" + id)
            .then(r => {
                return r.json();
            })
            .then(r => {
                if (r.ok) {
                    preencherModal(r.fornecedor);
                    modalFornecedor.show();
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

        // guarda os dados originais para comparar ao salvar
        original = f;

        document.getElementById("idEdicao").value = f.id_pessoa;
        document.getElementById("forEmail").value = f.email;
        document.getElementById("forTelefone").value = f.telefone || "";
        document.getElementById("forAtivo").value = f.ativo;
        document.getElementById("forRazaoSocial").value = f.razao_social;
        document.getElementById("forNomeFantasia").value =
            f.nome_fantasia || "";
        document.getElementById("forCnpj").value = f.cnpj;
        document.getElementById("forCep").value = f.cep || "";
        document.getElementById("forRua").value = f.logradouro || "";
        document.getElementById("forNumero").value = f.numero || "";
        document.getElementById("forBairro").value = f.bairro || "";
        document.getElementById("forCidade").value = f.cidade || "";
        document.getElementById("forEstado").value = f.uf || "";
        document.getElementById("forComplemento").value =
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
        let email = document.getElementById("forEmail");
        let tel = document.getElementById("forTelefone");
        let ativo = document.getElementById("forAtivo");
        let qtdTel = limparNumero(tel.value).length;

        validarSeMudou(email, "email", email.value.indexOf("@") > 0 &&
            email.value.indexOf(".") > 0);
        validarSeMudou(tel, "telefone", qtdTel == 10 || qtdTel == 11);

        // tb_pessoa_juridica
        let razao = document.getElementById("forRazaoSocial");
        let fantasia = document.getElementById("forNomeFantasia");
        let cnpj = document.getElementById("forCnpj");

        validarSeMudou(razao, "razao_social",
            razao.value.trim().length >= 3);
        validarSeMudou(fantasia, "nome_fantasia",
            fantasia.value.trim().length >= 3);
        validarSeMudou(cnpj, "cnpj", validarCNPJValor(cnpj.value));

        // tb_endereco
        let cep = document.getElementById("forCep");
        let rua = document.getElementById("forRua");
        let numero = document.getElementById("forNumero");
        let bairro = document.getElementById("forBairro");
        let cidade = document.getElementById("forCidade");
        let estado = document.getElementById("forEstado");

        let semEndereco = cep.value == "" && rua.value.trim() == "" &&
            numero.value == "" && bairro.value.trim() == "" &&
            cidade.value.trim() == "" && estado.value == "";

        // tinha endereço no banco?
        let tinhaEndereco = editando && texto(original.cep) != "";

        if (editando && !tinhaEndereco && semEndereco) {
            // fornecedor sem endereço continua sem: não valida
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
            telefone: tel.value,
            ativo: ativo.value,
            razao_social: razao.value.trim(),
            nome_fantasia: fantasia.value.trim(),
            cnpj: cnpj.value,
            cep: cep.value,
            logradouro: rua.value.trim(),
            numero: numero.value,
            complemento: document.getElementById("forComplemento")
                .value.trim(),
            bairro: bairro.value.trim(),
            cidade: cidade.value.trim(),
            uf: estado.value
        };

        let url = "/fornecedores/cadastrar";
        if (editando) {
            url = "/fornecedores/alterar";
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
                modalFornecedor.hide();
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
                'Deseja realmente excluir o fornecedor "' +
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

        fetch("/fornecedores/excluir", {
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

    // ---------- Busca na tabela ----------
    // (razão social, nome fantasia, CNPJ ou e-mail)
    document.getElementById("buscaFornecedor")
        .addEventListener("input", function () {
            let termo = this.value.toLowerCase().trim();
            let linhas = document.querySelectorAll(".linha-fornecedor");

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
