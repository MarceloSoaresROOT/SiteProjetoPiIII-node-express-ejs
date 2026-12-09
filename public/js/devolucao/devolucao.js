// Tela Devolução do pedido (cliente)
// - marca os itens que quer devolver
// - motivo de lista fixa; observação obrigatória quando for "Outro"
// - Defeito vai direto para o descarte; os demais voltam ao estoque
// - grava tudo de uma vez

document.addEventListener("DOMContentLoaded", function () {
    console.log("entrou")

    let linhas = document.querySelectorAll('.linha-item');
    let btn = document.querySelector('#btnConfirmarDevolucao');
    let resumo = document.querySelector('#resumoDevolucao');
    let caixaMensagem = document.querySelector('#mensagemDevolucao');

    // mensagem guardada antes de recarregar a página
    mostrarMensagemGuardada(caixaMensagem);

    linhas.forEach(function (linha) {
        linha.querySelector('.chkItem').addEventListener("change", function () {
            alternarLinha(linha);
        })

        linha.querySelector('.selMotivo').addEventListener("change", function () {
            atualizarDestino(linha);
        })
    })

    if (btn) {
        btn.addEventListener("click", gravar)
    }

    // habilita ou desabilita os campos da linha conforme o "Devolver"
    function alternarLinha(linha) {
        let marcado = linha.querySelector('.chkItem').checked;

        linha.querySelector('.inputQtd').disabled = !marcado;
        linha.querySelector('.selMotivo').disabled = !marcado;
        linha.querySelector('.txtObs').disabled = !marcado;
        linha.classList.toggle('selecionada', marcado);

        if (!marcado) {
            linha.querySelector('.selMotivo').value = '';
            linha.querySelector('.txtObs').value = '';
            linha.querySelector('.inputQtd').classList.remove('is-invalid');
            linha.querySelector('.selMotivo').classList.remove('is-invalid');
            linha.querySelector('.txtObs').classList.remove('is-invalid');
        }

        atualizarDestino(linha);
        atualizarResumo();
    }

    // mostra para onde o item vai conforme o motivo
    function atualizarDestino(linha) {
        let motivo = linha.querySelector('.selMotivo').value;
        let destino = linha.querySelector('.destinoItem');
        let obs = linha.querySelector('.txtObs');

        if (motivo == '') {
            destino.textContent = '';
            destino.className = 'small mt-1 destinoItem';
        }
        else if (motivo == 'Defeito') {
            destino.textContent = 'Vai direto para o descarte.';
            destino.className = 'small mt-1 destinoItem text-danger';
        }
        else {
            destino.textContent = 'Volta ao estoque, no lote ' + linha.dataset.numeroLote + '.';
            destino.className = 'small mt-1 destinoItem text-success';
        }

        obs.placeholder = motivo == 'Outro' ? 'Descreva o motivo (obrigatório)' : 'Opcional';
    }

    function atualizarResumo() {
        let qtd = document.querySelectorAll('.chkItem:checked').length;

        if (qtd == 0) {
            resumo.textContent = 'Nenhum item selecionado.';
        }
        else {
            resumo.textContent = qtd + (qtd == 1 ? ' item selecionado.' : ' itens selecionados.');
        }
    }

    function marcar(campo, valido) {
        campo.classList.toggle('is-invalid', !valido);
        return valido;
    }

    function gravar() {
        let selecionadas = document.querySelectorAll('.linha-item .chkItem:checked');

        if (selecionadas.length == 0) {
            exibirMensagem(caixaMensagem, 'Marque pelo menos um item para devolver.', 'warning');
            return;
        }

        let itens = [];
        let valido = true;

        selecionadas.forEach(function (chk) {
            let linha = chk.closest('.linha-item');

            let campoQtd = linha.querySelector('.inputQtd');
            let campoMotivo = linha.querySelector('.selMotivo');
            let campoObs = linha.querySelector('.txtObs');

            let max = parseInt(linha.dataset.max);
            let qtd = Number(campoQtd.value);
            let motivo = campoMotivo.value;
            let obs = campoObs.value.trim();

            let qtdOk = marcar(campoQtd, Number.isInteger(qtd) && qtd >= 1 && qtd <= max);
            let motivoOk = marcar(campoMotivo, motivo != '');
            let obsOk = marcar(campoObs, !(motivo == 'Outro' && obs == ''));

            if (!qtdOk || !motivoOk || !obsOk) {
                valido = false;
                return;
            }

            itens.push({
                id_produto: linha.dataset.produto,
                id_lote: linha.dataset.lote,
                quantidade: qtd,
                motivo: motivo,
                observacao: obs
            })
        })

        if (!valido) {
            exibirMensagem(caixaMensagem, 'Confira a quantidade, o motivo e a observação dos itens marcados.', 'danger');
            caixaMensagem.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        if (!confirm('Confirmar a devolução de ' + itens.length + (itens.length == 1 ? ' item?' : ' itens?'))) {
            return;
        }

        // evita clique duplo
        btn.disabled = true;

        let obj =
        {
            id_pedido: document.querySelector('#id_pedido').value,
            itens: itens
        }

        fetch("/devolucoes/gravar", {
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
                guardarMensagem(r.msg, 'success');
                window.location.reload();
            }
            else {
                console.log(r.ok)
                exibirMensagem(caixaMensagem, r.msg, 'danger');
                caixaMensagem.scrollIntoView({ behavior: 'smooth', block: 'center' });
                btn.disabled = false;
            }
        })
    }

})
