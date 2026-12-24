const INTERVALO_ATUALIZACAO = 15000;

const TELAS = {
  painel: { titulo: 'Painel', montar: telaPainel },
  medicos: { titulo: 'Médicos', montar: telaMedicos },
  cirurgioes: { titulo: 'Cirurgiões', montar: telaCirurgioes },
  credenciadas: { titulo: 'Credenciadas', montar: telaCredenciadas },
  orientacoes: { titulo: 'Orientações', montar: telaOrientacoes },
  avisos: { titulo: 'Avisos e notícias', montar: telaAvisos },
  historico: { titulo: 'Histórico', montar: telaHistorico, liberada: podeEditar },
  ti: { titulo: 'Área do TI', montar: telaTi, liberada: ehTi }
};

const tela = document.getElementById('tela');
let telaAtual = 'painel';
let pedidoAtual = 0;

function irPara(nome) {
  telaAtual = nome;
  orientacaoAberta = null;
  campoBusca.value = '';
  mostrarTela();
  tela.scrollTop = 0;
}

function mostrarMenu() {
  const buscando = campoBusca.value.trim() !== '';
  const itens = Object.entries(TELAS)
    .filter(([, item]) => !item.liberada || item.liberada())
    .map(([nome, item]) => {
      const link = botaoIcone(nome, item.titulo, () => irPara(nome));
      if (!buscando && nome === telaAtual) link.setAttribute('aria-current', 'page');
      return link;
    });
  document.getElementById('menu').replaceChildren(...itens);
}

async function mostrarTela() {
  // Uma tela lenta não pode aparecer por cima de outra aberta depois dela
  const pedido = ++pedidoAtual;
  mostrarMenu();
  mostrarFaixa();
  const montar = campoBusca.value.trim() ? telaBusca : TELAS[telaAtual].montar;
  const conteudo = await tentar(async () => montar());
  if (conteudo && pedido === pedidoAtual) {
    tela.replaceChildren(...conteudo.filter(Boolean));
  }
}

async function abrirApp(conta) {
  usuario = conta;
  await recarregar();
  if (TELAS[telaAtual].liberada && !TELAS[telaAtual].liberada()) telaAtual = 'painel';
  document.getElementById('iniciais').textContent = iniciais(usuario.nome);
  document.getElementById('nome-usuario').textContent = usuario.nome;
  document.getElementById('perfil-usuario').textContent = PERFIS[usuario.perfil];
  entrada.hidden = true;
  conteudoEntrada.replaceChildren(); // não deixa a senha digitada na página
  document.getElementById('app').hidden = false;
  mostrarTela();
}

async function iniciar() {
  try {
    const { acessivel, pasta } = await pedir('status');
    if (!acessivel) return mostrarPastaInacessivel(pasta);
    const estado = await pedir('estado');
    if (estado.usuario) return await abrirApp(estado.usuario);
    return estado.primeiroAcesso ? mostrarPrimeiroAcesso(pasta) : mostrarLogin();
  } catch (erro) {
    return mostrarEntrada(criar('p', { classe: 'erro' }, erro.message), botao('Tentar de novo', iniciar));
  }
}

// Busca o que os colegas mudaram, sem interromper quem está digitando.
let semRede = false;
setInterval(async () => {
  if (!usuario || janela.open || document.querySelector('[data-editando]')) return;
  try {
    const mudou = await recarregar();
    if (semRede) avisar('Conexão com a pasta de dados restabelecida.');
    semRede = false;
    const ocupado = janela.open || document.querySelector('[data-editando]');
    if (mudou && usuario && !ocupado) mostrarTela();
  } catch (erro) {
    if (/sessão terminou/.test(erro.message)) iniciar();
    else if (!semRede) avisar(erro.message, true);
    semRede = true;
  }
}, INTERVALO_ATUALIZACAO);

const botaoTema = document.getElementById('trocar-tema');

function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  const escuro = tema === 'escuro';
  botaoTema.replaceChildren(icone(escuro ? 'sol' : 'lua'), escuro ? 'Tema claro' : 'Tema escuro');
  localStorage.setItem('tema', tema);
}

botaoTema.addEventListener('click', () => {
  aplicarTema(document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro');
});

const botaoSenha = document.getElementById('trocar-senha');
botaoSenha.append(icone('chave'), 'Trocar senha');
botaoSenha.addEventListener('click', () => abrirJanela({
  titulo: 'Trocar senha',
  campos: [
    { nome: 'atual', rotulo: 'Senha atual', tipo: 'senha' },
    { nome: 'nova', rotulo: 'Senha nova (mínimo de 8 caracteres)', tipo: 'senha' },
    { nome: 'repetir', rotulo: 'Repita a senha nova', tipo: 'senha' }
  ],
  salvar: async dados => {
    if (dados.nova !== dados.repetir) throw new Error('As senhas não são iguais.');
    await pedir('trocarSenha', dados.atual, dados.nova);
    avisar('Senha trocada.');
  }
}));

const botaoSair = document.getElementById('sair');
botaoSair.append(icone('sair'), 'Sair');
botaoSair.addEventListener('click', () => tentar(async () => {
  await pedir('sair');
  telaAtual = 'painel';
  campoBusca.value = '';
  iniciar();
}));

aplicarTema(localStorage.getItem('tema') || 'claro');
iniciar();
