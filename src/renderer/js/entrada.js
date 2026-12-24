const entrada = document.getElementById('entrada');
const conteudoEntrada = document.getElementById('conteudo-entrada');

function formulario(campos, textoBotao, enviar) {
  const erro = criar('p', { classe: 'erro', role: 'alert' });
  const enviarBotao = criar('button', { type: 'submit' }, textoBotao);
  const form = criar('form', { classe: 'campos', noValidate: true },
    ...campos.map(campo => montarCampo(campo, campo.valor)), erro, enviarBotao);

  form.addEventListener('submit', async evento => {
    evento.preventDefault();
    erro.textContent = '';
    enviarBotao.disabled = true;
    try {
      await enviar(form.elements);
    } catch (falha) {
      erro.textContent = falha.message;
    } finally {
      enviarBotao.disabled = false;
    }
  });
  return form;
}

function botaoPasta(texto) {
  return botao(texto, () => tentar(async () => {
    if (await pedir('escolherPasta')) iniciar();
  }), 'link');
}

function mostrarEntrada(...conteudo) {
  usuario = null;
  document.getElementById('app').hidden = true;
  if (janela.open) janela.close();
  conteudoEntrada.replaceChildren(...conteudo.filter(Boolean));
  entrada.hidden = false;
  conteudoEntrada.querySelector('input, button')?.focus();
}

function mostrarLogin(mensagem) {
  mostrarEntrada(
    criar('h1', {}, 'Entrar'),
    mensagem ? criar('p', { classe: 'certo', role: 'status' }, mensagem) : null,
    formulario([
      { nome: 'login', rotulo: 'Usuário' },
      { nome: 'senha', rotulo: 'Senha', tipo: 'senha' }
    ], 'Entrar', async campos => {
      const conta = await pedir('entrar', campos.login.value, campos.senha.value);
      await abrirApp(conta);
    }),
    botao('Esqueci minha senha', mostrarEsqueci, 'link'),
    criar('hr'),
    botaoPasta('Usar outra pasta de dados'));
}

function mostrarEsqueci() {
  mostrarEntrada(
    criar('h1', {}, 'Esqueci minha senha'),
    criar('p', {}, 'Informe seu usuário. O TI recebe o pedido e cria uma senha nova para você.'),
    formulario([{ nome: 'login', rotulo: 'Usuário' }], 'Pedir senha nova ao TI', async campos => {
      if (!campos.login.value.trim()) throw new Error('Informe seu usuário.');
      await pedir('pedirSenha', campos.login.value);
      mostrarLogin('Pedido enviado. Se o usuário existir, ele já aparece para o TI.');
    }),
    criar('hr'),
    botao('Sou do TI e tenho um código de recuperação', mostrarRecuperar, 'link'),
    botao('Voltar para o login', () => mostrarLogin(), 'link'));
}

function mostrarRecuperar() {
  mostrarEntrada(
    criar('h1', {}, 'Usar código de recuperação'),
    criar('p', {}, 'É o código de 20 letras e números mostrado quando a conta de TI foi criada.'),
    formulario([
      { nome: 'login', rotulo: 'Usuário' },
      { nome: 'codigo', rotulo: 'Código' },
      { nome: 'senha', rotulo: 'Senha nova (mínimo de 8 caracteres)', tipo: 'senha' },
      { nome: 'repetir', rotulo: 'Repita a senha nova', tipo: 'senha' }
    ], 'Trocar senha e entrar', async campos => {
      conferirRepetida(campos);
      const { usuario: conta, codigo } =
        await pedir('recuperar', campos.login.value, campos.codigo.value, campos.senha.value);
      await abrirApp(conta);
      mostrarCodigo(codigo);
    }),
    botao('Voltar', mostrarEsqueci, 'link'));
}

function conferirRepetida(campos) {
  if (campos.senha.value !== campos.repetir.value) throw new Error('As senhas não são iguais.');
}

function mostrarPrimeiroAcesso(pasta) {
  mostrarEntrada(
    criar('h1', {}, 'Primeiro acesso'),
    criar('p', {}, 'Crie a primeira conta. Ela terá perfil de TI.'),
    formulario([
      { nome: 'nome', rotulo: 'Seu nome', max: 60 },
      { nome: 'login', rotulo: 'Usuário', max: 30 },
      { nome: 'senha', rotulo: 'Senha (mínimo de 8 caracteres)', tipo: 'senha' },
      { nome: 'repetir', rotulo: 'Repita a senha', tipo: 'senha' },
      { nome: 'comExemplo', rotulo: 'Começar com dados fictícios', tipo: 'booleano' }
    ], 'Criar conta', async campos => {
      conferirRepetida(campos);
      const { usuario: conta, codigo } = await pedir('primeiroAcesso', {
        nome: campos.nome.value,
        login: campos.login.value,
        senha: campos.senha.value,
        comExemplo: campos.comExemplo.checked
      });
      await abrirApp(conta);
      mostrarCodigo(codigo);
    }),
    criar('p', { classe: 'detalhe' }, `Pasta de dados: ${pasta}`),
    botaoPasta('A equipe já usa o MedClin? Escolha a pasta da rede'));
}

function mostrarPastaInacessivel(pasta) {
  mostrarEntrada(
    criar('h1', {}, 'Sem acesso aos dados'),
    criar('p', {}, 'Não foi possível abrir a pasta de dados. Verifique se a rede está conectada.'),
    criar('p', { classe: 'detalhe' }, pasta),
    criar('div', { classe: 'acoes' },
      botao('Tentar de novo', iniciar),
      botaoPasta('Escolher outra pasta')));
}
