let tipoOrientacao = 'doenca';
let orientacaoAberta = null;

function porTitulo(a, b) {
  return a.titulo.localeCompare(b.titulo, 'pt-BR');
}

function abrirOrientacao(orientacao) {
  tipoOrientacao = orientacao.tipo;
  irPara('orientacoes');
  orientacaoAberta = orientacao.tipo === 'prazo' ? null : orientacao.id;
  mostrarTela();
}

function telaOrientacoes() {
  const aberta = db.orientacoes.find(o => o.id === orientacaoAberta);
  if (aberta) return detalheOrientacao(aberta);

  const lista = db.orientacoes.filter(o => o.tipo === tipoOrientacao);
  let conteudo;
  if (!lista.length) conteudo = criar('p', { classe: 'vazio' }, 'Nenhuma orientação cadastrada.');
  else if (tipoOrientacao === 'prazo') conteudo = tabelaPrazos(lista);
  else {
    conteudo = criar('div', { classe: 'orientacoes' }, ...lista.sort(porTitulo).map(cartaoOrientacao));
  }

  return [
    criar('div', { classe: 'cabecalho' },
      criar('h1', {}, 'Orientações ao paciente'),
      criar('div', { classe: 'acoes nao-imprimir' },
        podeEditar() ? botaoIcone('mais', 'Adicionar orientação',
          () => formularioOrientacao({ tipo: tipoOrientacao })) : null,
        botaoIcone('imprimir', 'Imprimir', () => window.print(), 'secundario'))),
    avisoDeApoio(),
    abas(TIPO_ORIENTACAO, tipoOrientacao, chave => {
      tipoOrientacao = chave;
      mostrarTela();
    }),
    tipoOrientacao === 'prazo' && lista.length
      ? criar('p', {}, 'Prazo máximo para o plano de saúde garantir o atendimento, depois da carência e conforme a cobertura.')
      : null,
    conteudo
  ];
}

function avisoDeApoio() {
  return criar('p', { classe: 'detalhe' },
    'Material de apoio para a equipe. Não substitui a avaliação de um profissional de saúde.');
}

function cartaoOrientacao(orientacao) {
  return criar('button', { type: 'button', classe: 'orientacao', aoClicar: () => abrirOrientacao(orientacao) },
    icone(orientacao.tipo === 'doenca' ? 'orientacoes' : 'lista'),
    criar('strong', {}, orientacao.titulo),
    criar('span', {}, orientacao.resumo));
}

function detalheOrientacao(orientacao) {
  return [
    botaoIcone('voltar', TIPO_ORIENTACAO[orientacao.tipo], () => {
      orientacaoAberta = null;
      mostrarTela();
    }, 'link nao-imprimir'),
    criar('div', { classe: 'cabecalho' },
      criar('h1', {}, orientacao.titulo),
      criar('div', { classe: 'acoes nao-imprimir' },
        botaoIcone('imprimir', 'Imprimir', () => window.print(), 'secundario'),
        ...acoesOrientacao(orientacao))),
    criar('article', { classe: 'leitura' },
      criar('p', { classe: 'resumo' }, orientacao.resumo),
      orientacao.atencao ? criar('div', { classe: 'atencao-medica' },
        criar('h2', {}, icone('alerta'), 'Atenção'), ...paragrafos(orientacao.atencao)) : null,
      orientacao.informar ? criar('div', { classe: 'informar' },
        criar('h2', {}, 'O que informar'), ...paragrafos(orientacao.informar)) : null,
      rodapeOrientacao(orientacao)),
    avisoDeApoio()
  ];
}

function acoesOrientacao(orientacao) {
  if (!podeEditar()) return [];
  return [
    botao('Editar', () => formularioOrientacao(orientacao), 'link'),
    botao('Excluir', () => confirmarExclusao(orientacao.titulo, () =>
      excluirRegistro('orientacoes', orientacao.id)), 'link')
  ];
}

function rodapeOrientacao(orientacao) {
  const data = new Date(orientacao.atualizadoEm).toLocaleDateString('pt-BR');
  return criar('div', { classe: 'fonte' },
    criar('p', { classe: 'detalhe' },
      `${orientacao.fonte ? `Fonte: ${orientacao.fonte}. ` : ''}Atualizado em ${data}.`),
    orientacao.link ? botao('Abrir a página oficial',
      () => tentar(() => pedir('abrirLink', orientacao.link)), 'link nao-imprimir') : null);
}

function tabelaPrazos(lista) {
  // Imediato primeiro, depois do menor para o maior; sem número vai para o fim
  const dias = o => /imediato/i.test(o.prazo) ? 0 : parseInt(o.prazo, 10) || Infinity;
  const ordenados = [...lista].sort((a, b) => {
    const [x, y] = [dias(a), dias(b)];
    return x === y ? porTitulo(a, b) : x - y;
  });
  const linhas = ordenados.map(o => criar('tr', {},
    criar('td', {}, criar('strong', {}, o.titulo)),
    criar('td', { classe: 'prazo' }, o.prazo),
    criar('td', {}, o.resumo),
    podeEditar() ? criar('td', { classe: 'botoes nao-imprimir' }, ...acoesOrientacao(o)) : null));
  const titulos = ['Atendimento', 'Prazo máximo', 'Vale para'];
  if (podeEditar()) titulos.push('');

  const fontes = [...new Map(ordenados.filter(o => o.fonte).map(o => [o.fonte, o])).values()];
  return criar('div', { classe: 'bloco' }, tabela(titulos, linhas, ''), ...fontes.map(rodapeOrientacao));
}

function formularioOrientacao(orientacao) {
  abrirJanela({
    titulo: orientacao.id ? 'Editar orientação' : 'Adicionar orientação',
    valores: orientacao,
    campos: [
      { nome: 'titulo', rotulo: 'Título', max: 100 },
      { nome: 'tipo', rotulo: 'Tipo', tipo: 'opcao', opcoes: TIPO_ORIENTACAO },
      { nome: 'prazo', rotulo: 'Prazo (só para prazos de espera)', max: 60 },
      { nome: 'fonte', rotulo: 'Fonte', max: 200 },
      { nome: 'resumo', rotulo: 'Resumo', tipo: 'longo', max: 400 },
      { nome: 'informar', rotulo: 'O que informar, um item por linha', tipo: 'longo', max: 1500 },
      { nome: 'atencao', rotulo: 'Sinais de alerta ou cuidados', tipo: 'longo', max: 800 },
      { nome: 'link', rotulo: 'Link oficial (gov.br)', max: 300 }
    ],
    salvar: dados => salvarRegistro('orientacoes', dados)
  });
}
