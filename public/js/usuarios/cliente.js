document.addEventListener('DOMContentLoaded', () => {
  const formCriarConta = document.querySelector('#formCriarConta');

  // quando o cliente está logado o modal não existe na página
  if (!formCriarConta) return;

  const abaEntrar = document.querySelector('#abaEntrar');
  const loginEmail = document.querySelector('#loginEmail');
  const loginSenha = document.querySelector('#loginSenha');
  const cadNome = document.querySelector('#cadNome');
  const cadCpf = document.querySelector('#cadCpf');
  const cadNascimento = document.querySelector('#cadNascimento');
  const cadEmail = document.querySelector('#cadEmail');
  const cadTelefone = document.querySelector('#cadTelefone');
  const cadSenha = document.querySelector('#cadSenha');
  const erroCadastro = document.querySelector('#erroCadastro');
  const sucessoCadastro = document.querySelector('#sucessoCadastro');
  const btnCadastrar = document.querySelector('#btnCadastrar');
  const textoBtnCadastrar = document.querySelector('#textoBtnCadastrar');

  function mostrar(alerta, msg) {
    alerta.textContent = msg;
    alerta.classList.remove('d-none');
  }

  function esconder(...alertas) {
    alertas.forEach((a) => a.classList.add('d-none'));
  }

  formCriarConta.addEventListener('submit', async (e) => {
    e.preventDefault();
    esconder(erroCadastro, sucessoCadastro);

    // as validações ficam no seu outro arquivo;
    // se algum campo ficou marcado como inválido, não envia
    if (formCriarConta.querySelector('.is-invalid')) return;

    btnCadastrar.disabled = true;
    textoBtnCadastrar.textContent = 'Cadastrando...';

    try {
      const resp = await fetch('/cadastrar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: cadNome.value.trim(),
          cpf: cadCpf.value,
          nascimento: cadNascimento.value, // AAAA-MM-DD
          email: cadEmail.value.trim(),
          telefone: cadTelefone.value,
          senha: cadSenha.value
        })
      });

      const dados = await resp.json(); // { ok, msg }

      if (dados.ok) {
        const emailCadastrado = cadEmail.value.trim();

        mostrar(sucessoCadastro, dados.msg || 'Conta criada com sucesso!');
        formCriarConta.reset();
        formCriarConta.querySelectorAll('.is-valid, .is-invalid').forEach((c) => c.classList.remove('is-valid', 'is-invalid'));

        // dá tempo de ler a mensagem e vai para a aba Entrar com o e-mail preenchido
        setTimeout(() => {
          esconder(sucessoCadastro);
          loginEmail.value = emailCadastrado;
          bootstrap.Tab.getOrCreateInstance(abaEntrar).show();
          loginSenha.focus();
        }, 1500);
      } else {
        mostrar(erroCadastro, dados.msg || 'Não foi possível criar a conta.');
      }
    } catch (err) {
      mostrar(erroCadastro, 'Erro ao cadastrar. Tente novamente.');
    } finally {
      btnCadastrar.disabled = false;
      textoBtnCadastrar.textContent = 'Cadastrar';
    }
  });
});
