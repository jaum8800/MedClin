let filtroCategoria = '';

// Urgentes, depois fixados, depois os mais novos
function avisosEmOrdem() {
  const peso = aviso => (aviso.categoria === 'urgente' ? 2 : 0) + (aviso.fixado ? 1 : 0);
  return [...db.avisos].sort((a, b) => peso(b) - peso(a) || b.data.localeCompare(a.data));
}

function telaAvisos() {
  const avisos = avisosEmOrdem().filter(aviso => !filtroCategoria || aviso.categoria === filtroCategoria);
  return [
    criar('div', { classe: 'cabecalho' },
      criar('h1', {}, 'Avisos e notícias'),
      podeEditar() ? botaoIcone('mais', 'Publicar', () => formularioAviso({}), 'nao-imprimir') : null),
    abas({ '': 'Todos', ...CATEGORIA }, filtroCategoria, chave => {
      filtroCategoria = chave;
      mostrarTela();
    }),
    avisos.length
      ? criar('div', { classe: 'lista-avisos' }, ...avisos.map(aviso => cartaoAviso(aviso, podeEditar())))
      : criar('p', { classe: 'vazio' }, 'Nada publicado aqui.')
  ];
}

function abas(opcoes, atual, escolher) {
  return criar('div', { classe: 'abas nao-imprimir' },
    ...Object.entries(opcoes).map(([chave, texto]) => criar('button', {
      type: 'button',
      'aria-pressed': String(chave === atual),
      aoClicar: () => escolher(chave)
    }, texto)));
}

function cartaoAviso(aviso, comAcoes) {
  const tipos = { urgente: 'ruim', noticia: 'bom', aviso: 'neutro' };
  return criar('article', { classe: 'cartao' },
    criar('div', { classe: 'topo-aviso' },
      etiqueta(CATEGORIA[aviso.categoria], tipos[aviso.categoria]),
      aviso.fixado ? criar('span', { classe: 'detalhe' }, 'Fixado') : null,
      criar('span', { classe: 'detalhe' }, dataHora(aviso.data))),
    criar('h3', {}, aviso.titulo),
    criar('p', { classe: 'mensagem' }, aviso.mensagem),
    criar('p', { classe: 'detalhe' }, `Por ${aviso.autor}`),
    comAcoes ? criar('div', { classe: 'acoes nao-imprimir' },
      botao('Editar', () => formularioAviso(aviso), 'link'),
      botao('Excluir', () =>
        confirmarExclusao(aviso.titulo, () => excluirRegistro('avisos', aviso.id)), 'link')) : null);
}

// O aviso urgente mais novo aparece no topo de todas as telas
function mostrarFaixa() {
  const urgente = avisosEmOrdem().find(aviso => aviso.categoria === 'urgente');
  const faixa = document.getElementById('faixa');
  faixa.hidden = !urgente;
  if (urgente) faixa.replaceChildren(icone('avisos'), criar('span', {}, urgente.titulo));
}

document.getElementById('faixa').addEventListener('click', () => {
  filtroCategoria = 'urgente';
  irPara('avisos');
});

function formularioAviso(aviso) {
  abrirJanela({
    titulo: aviso.id ? 'Editar publicação' : 'Publicar para a equipe',
    valores: { categoria: 'aviso', ...aviso },
    campos: [
      { nome: 'categoria', rotulo: 'Tipo', tipo: 'opcao', opcoes: CATEGORIA },
      { nome: 'titulo', rotulo: 'Título', max: 80 },
      { nome: 'mensagem', rotulo: 'Mensagem', tipo: 'longo', max: 500 },
      { nome: 'fixado', rotulo: 'Fixar no topo do mural', tipo: 'booleano' }
    ],
    salvar: dados => salvarRegistro('avisos', dados)
  });
}
