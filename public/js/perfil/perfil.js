// Meu perfil (cliente logado)
document.addEventListener("DOMContentLoaded", function () {

    let modalDados = new bootstrap.Modal(document.getElementById("modalDados"));
    let modalEndereco = new bootstrap.Modal(document.getElementById("modalEndereco"));

    let ehPJ = document.getElementById("tipoCliente").value == "PJ";

    // mensagens
    function mostrarMensagem(texto, sucesso) {
        let msg = document.getElementById("mensagemPerfil");
        msg.textContent = texto;
        msg.classList.remove("d-none", "alert-success", "alert-danger");
        msg.classList.add(sucesso ? "alert-success" : "alert-danger");
        msg.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function mostrarErro(div, texto) {
        div.textContent = texto;
        div.classList.remove("d-none");
    }

    // a mensagem de sucesso sobrevive ao reload da página
    function recarregarComMensagem(texto, aba) {
        sessionStorage.setItem("msgPerfil", texto);
        sessionStorage.setItem("abaPerfil", aba);
        window.location.reload();
    }

    let guardada = sessionStorage.getItem("msgPerfil");
    if (guardada != null) {
        let aba = sessionStorage.getItem("abaPerfil");
        sessionStorage.removeItem("msgPerfil");
        sessionStorage.removeItem("abaPerfil");
        if (aba) {
            bootstrap.Tab.getOrCreateInstance(document.getElementById(aba)).show();
        }
        mostrarMensagem(guardada, true);
    }

    function limparMarcacoes(form) {
        let campos = form.querySelectorAll(".is-valid, .is-invalid");
        for (let i = 0; i < campos.length; i++) {
            limparValidacao(campos[i]);
        }
    }

    function validar(campo, condicao) {
        if (condicao) campoValido(campo);
        else campoInvalido(campo);
        return condicao;
    }

    function enviar(url, obj) {
        return fetch(url, {
            method: "POST",
            body: JSON.stringify(obj),
            headers: { "Content-Type": "application/json" }
        }).then(r => r.json());
    }

    // máscaras
    function mascaraTelefone(campo) {
        let v = campo.value.replace(/\D/g, "").substring(0, 11);
        v = v.replace(/(\d{2})(\d)/, "($1) $2");
        v = v.replace(/(\d{5})(\d)/, "$1-$2");
        campo.value = v;
    }

    let dadTelefone = document.getElementById("dadTelefone");
    dadTelefone.addEventListener("input", function () { mascaraTelefone(this); });

    if (!ehPJ) {
        document.getElementById("dadCpf").addEventListener("input", function () {
            let v = this.value.replace(/\D/g, "").substring(0, 11);
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d)/, "$1.$2");
            v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
            this.value = v;
        });
    }
    else {
        document.getElementById("dadCnpj").addEventListener("input", function () {
            let v = this.value.replace(/\D/g, "").substring(0, 14);
            v = v.replace(/^(\d{2})(\d)/, "$1.$2");
            v = v.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
            v = v.replace(/\.(\d{3})(\d)/, ".$1/$2");
            v = v.replace(/(\d{4})(\d)/, "$1-$2");
            this.value = v;
        });
    }

    let endCep = document.getElementById("endCep");
    endCep.addEventListener("input", function () {
        let v = this.value.replace(/\D/g, "").substring(0, 8);
        this.value = v.replace(/(\d{5})(\d)/, "$1-$2");
        document.getElementById("erroCep").textContent = "";
    });
    endCep.addEventListener("blur", function () {
        preencherEnderecoCep("endCep", "endRua", "endBairro",
            "endCidade", "endUf", "erroCep");
    });

    // DADOS CADASTRAIS
    let formDados = document.getElementById("formDados");
    let erroDados = document.getElementById("erroDados");

    document.getElementById("btnAlterarDados").addEventListener("click", function () {
        erroDados.classList.add("d-none");
        limparMarcacoes(formDados);
        modalDados.show();
    });

    formDados.addEventListener("submit", function (e) {
        e.preventDefault();
        erroDados.classList.add("d-none");

        let ok = true;
        let obj = {};

        let email = document.getElementById("dadEmail");
        if (!validar(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()))) ok = false;

        let qtdTel = dadTelefone.value.replace(/\D/g, "").length;
        if (dadTelefone.value.trim() != "") {
            if (!validar(dadTelefone, qtdTel == 10 || qtdTel == 11)) ok = false;
        }

        if (ehPJ) {
            let razao = document.getElementById("dadRazao");
            let cnpj = document.getElementById("dadCnpj");
            if (!validar(razao, razao.value.trim().length >= 3)) ok = false;
            if (!validar(cnpj, validarCNPJValor(cnpj.value))) ok = false;

            obj.razao_social = razao.value.trim();
            obj.nome_fantasia = document.getElementById("dadFantasia").value.trim();
            obj.cnpj = cnpj.value;
        }
        else {
            let nome = document.getElementById("dadNome");
            let cpf = document.getElementById("dadCpf");
            let nasc = document.getElementById("dadNascimento");

            let n = nome.value.trim();
            if (!validar(nome, /^[A-Za-zÀ-ÿ\s]{3,}$/.test(n) && n.indexOf(" ") > 0)) ok = false;
            if (!validar(cpf, validarCPFValor(cpf.value))) ok = false;
            if (!validar(nasc, nasc.value != "" &&
                nasc.value >= nasc.min && nasc.value <= nasc.max)) ok = false;

            obj.nome = n;
            obj.cpf = cpf.value;
            obj.nascimento = nasc.value;
        }

        if (!ok) {
            mostrarErro(erroDados, "Corrija os campos marcados em vermelho.");
            return;
        }

        obj.email = email.value.trim();
        obj.telefone = dadTelefone.value;

        let btn = document.getElementById("btnSalvarDados");
        btn.disabled = true;

        enviar("/perfil/dados", obj)
            .then(r => {
                if (r.ok) {
                    modalDados.hide();
                    recarregarComMensagem(r.msg, "abaDados");
                }
                else {
                    mostrarErro(erroDados, r.msg);
                    btn.disabled = false;
                }
            })
            .catch(e => {
                mostrarErro(erroDados, "Erro de comunicação com o servidor.");
                btn.disabled = false;
            });
    });

    // ENDEREÇOS
    let formEndereco = document.getElementById("formEndereco");
    let erroEndereco = document.getElementById("erroEndereco");

    function abrirEndereco(dados) {
        formEndereco.reset();
        erroEndereco.classList.add("d-none");
        document.getElementById("erroCep").textContent = "";
        limparMarcacoes(formEndereco);

        if (dados) {
            document.getElementById("textoTituloEndereco").textContent = "Alterar endereço";
            document.getElementById("endId").value = dados.id;
            document.getElementById("endCep").value = dados.cep;
            document.getElementById("endRua").value = dados.logradouro;
            document.getElementById("endNumero").value = dados.numero;
            document.getElementById("endComplemento").value = dados.complemento;
            document.getElementById("endBairro").value = dados.bairro;
            document.getElementById("endCidade").value = dados.cidade;
            document.getElementById("endUf").value = dados.uf;
        }
        else {
            document.getElementById("textoTituloEndereco").textContent = "Novo endereço";
            document.getElementById("endId").value = "0";
        }

        modalEndereco.show();
    }

    document.getElementById("btnNovoEndereco").addEventListener("click", function () {
        abrirEndereco(null);
    });

    let btnsEndereco = document.querySelectorAll(".btnAlterarEndereco");
    for (let i = 0; i < btnsEndereco.length; i++) {
        btnsEndereco[i].addEventListener("click", function () {
            abrirEndereco(this.dataset);
        });
    }

    formEndereco.addEventListener("submit", function (e) {
        e.preventDefault();
        erroEndereco.classList.add("d-none");

        let cep = document.getElementById("endCep");
        let rua = document.getElementById("endRua");
        let numero = document.getElementById("endNumero");
        let bairro = document.getElementById("endBairro");
        let cidade = document.getElementById("endCidade");
        let uf = document.getElementById("endUf");

        let ok = true;
        if (!validar(cep, cep.value.replace(/\D/g, "").length == 8)) ok = false;
        if (!validar(rua, rua.value.trim().length >= 3)) ok = false;
        if (!validar(numero, numero.value.trim() != "")) ok = false;
        if (!validar(bairro, bairro.value.trim().length >= 2)) ok = false;
        if (!validar(cidade, cidade.value.trim().length >= 2)) ok = false;
        if (!validar(uf, uf.value != "")) ok = false;

        if (!ok) {
            mostrarErro(erroEndereco, "Corrija os campos marcados em vermelho.");
            return;
        }

        let btn = document.getElementById("btnSalvarEndereco");
        btn.disabled = true;

        enviar("/perfil/endereco", {
            id_endereco: document.getElementById("endId").value,
            cep: cep.value,
            logradouro: rua.value.trim(),
            numero: numero.value.trim(),
            complemento: document.getElementById("endComplemento").value.trim(),
            bairro: bairro.value.trim(),
            cidade: cidade.value.trim(),
            uf: uf.value
        })
            .then(r => {
                if (r.ok) {
                    modalEndereco.hide();
                    recarregarComMensagem(r.msg, "abaEnderecos");
                }
                else {
                    mostrarErro(erroEndereco, r.msg);
                    btn.disabled = false;
                }
            })
            .catch(e => {
                mostrarErro(erroEndereco, "Erro de comunicação com o servidor.");
                btn.disabled = false;
            });
    });

    // SENHA
    let formSenha = document.getElementById("formSenha");

    formSenha.addEventListener("submit", function (e) {
        e.preventDefault();

        let atual = document.getElementById("senhaAtual");
        let nova = document.getElementById("senhaNova");
        let conf = document.getElementById("senhaConf");

        let ok = true;
        if (!validar(atual, atual.value != "")) ok = false;
        if (!validar(nova, nova.value.length >= 6)) ok = false;
        if (!validar(conf, conf.value != "" && conf.value == nova.value)) ok = false;

        if (!ok) return;

        let btn = document.getElementById("btnSalvarSenha");
        btn.disabled = true;

        enviar("/perfil/senha", {
            senhaAtual: atual.value,
            senhaNova: nova.value,
            senhaConf: conf.value
        })
            .then(r => {
                btn.disabled = false;
                if (r.ok) {
                    formSenha.reset();
                    limparMarcacoes(formSenha);
                }
                mostrarMensagem(r.msg, r.ok);
            })
            .catch(e => {
                btn.disabled = false;
                mostrarMensagem("Erro de comunicação com o servidor.", false);
            });
    });
});
