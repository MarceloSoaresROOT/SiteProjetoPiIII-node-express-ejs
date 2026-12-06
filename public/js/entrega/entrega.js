document.addEventListener("DOMContentLoaded", function () {
    console.log("entrou")

    let modalidades = document.querySelectorAll('input[name="modalidade"]');
    let enderecos = document.querySelectorAll('input[name="endereco"]');
    let blocoEndereco = document.querySelector('#blocoEndereco');
    let blocoNovo = document.querySelector('#blocoNovoEndereco');
    let cep = document.querySelector('#compraCep');
    let btnCep = document.querySelector('#btnBuscaCep');
    let btnSalvar = document.querySelector('#btnSalvarEntrega');
    let erro = document.querySelector('#erroEntrega');

    // campos obrigatórios só quando o endereço novo está aberto
    let obrigatorios = ['#compraCep', '#compraRua', '#compraCidade', '#compraUf'];

    modalidades.forEach(function (r) {
        r.addEventListener("change", alternar)
    })

    enderecos.forEach(function (r) {
        r.addEventListener("change", alternar)
    })

    cep.addEventListener("keyup", mascaraCep)
    cep.addEventListener("blur", buscarCep)
    btnCep.addEventListener("click", buscarCep)
    btnSalvar.addEventListener("click", gravar)

    alternar();

    function modalidade() {
        return document.querySelector('input[name="modalidade"]:checked').value;
    }

    function enderecoEscolhido() {
        let marcado = document.querySelector('input[name="endereco"]:checked');
        return marcado ? marcado.value : null;
    }

    function alternar() {
        let entrega = modalidade() == 'ENTREGA';
        let novo = entrega && enderecoEscolhido() == 'NOVO';

        blocoEndereco.classList.toggle('d-none', !entrega);
        blocoNovo.classList.toggle('d-none', !novo);

        obrigatorios.forEach(function (sel) {
            document.querySelector(sel).required = novo;
        })
    }

    function mascaraCep() {
        let valor = cep.value.replace(/\D/g, '');
        valor = valor.replace(/(\d{5})(\d)/, '$1-$2');
        cep.value = valor;
    }

    function buscarCep() {
        let numeros = cep.value.replace(/\D/g, '');

        if (numeros.length !== 8) {
            return;
        }

        fetch('https://viacep.com.br/ws/' + numeros + '/json/')
            .then(function (resp) {
                return resp.json();
            })
            .then(function (data) {
                if (data.erro) {
                    mostrarErro('CEP não encontrado.');
                    return;
                }
                erro.classList.add('d-none');
                document.querySelector('#compraRua').value = data.logradouro || '';
                document.querySelector('#compraBairro').value = data.bairro || '';
                document.querySelector('#compraCidade').value = data.localidade || '';
                document.querySelector('#compraUf').value = data.uf || '';
                document.querySelector('#compraNumero').focus();
            })
            .catch(function () {
                mostrarErro('Erro ao buscar o CEP. Preencha o endereço manualmente.');
            })
    }

    function mostrarErro(texto) {
        erro.textContent = texto;
        erro.classList.remove('d-none');
    }

    function gravar(e) {
        // evita o envio normal do formulário
        e.preventDefault();

        let form = document.querySelector('#formEntrega');

        // mantém as validações do HTML (required)
        if (!form.reportValidity()) {
            return;
        }

        let id_pedido = document.querySelector('#id_pedido').value;
        let escolhido = enderecoEscolhido();

        let obj =
        {
            id_pedido: id_pedido,
            modalidade: modalidade(),
            id_endereco: null,
            novo: null
        }

        if (obj.modalidade == 'ENTREGA') {
            if (escolhido == null) {
                mostrarErro('Escolha ou cadastre um endereço de entrega.');
                return;
            }

            if (escolhido == 'NOVO') {
                obj.novo = {
                    cep: cep.value,
                    logradouro: document.querySelector('#compraRua').value,
                    numero: document.querySelector('#compraNumero').value,
                    complemento: document.querySelector('#compraComplemento').value,
                    bairro: document.querySelector('#compraBairro').value,
                    cidade: document.querySelector('#compraCidade').value,
                    uf: document.querySelector('#compraUf').value.toUpperCase()
                }
            }
            else {
                obj.id_endereco = escolhido;
            }
        }

        // evita clique duplo
        btnSalvar.disabled = true;

        fetch("/pedidos/entrega", {
            method: 'POST',
            body: JSON.stringify(obj),
            headers: {
                "Content-Type": "application/json",
            }
        })
        .then(r => {
            return r.json();
        })
        .then(r => {
            if (r.ok) {
                console.log(r.ok)
                window.location.href = "/pedidos/" + id_pedido + "/pagamento";
            }
            else {
                console.log(r.ok)
                mostrarErro(r.msg);
                btnSalvar.disabled = false;
            }
        })
    }

})
