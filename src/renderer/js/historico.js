async function telaHistorico() {
  const logs = await pedir('logs');
  const linhas = logs.map(log => criar('tr', {},
    criar('td', {}, dataHora(log.data)),
    criar('td', {}, log.usuario),
    criar('td', {}, PERFIS[log.perfil]),
    criar('td', {}, log.acao)));
  return [
    criar('div', { classe: 'cabecalho' },
      criar('h1', {}, 'Histórico'),
      criar('div', { classe: 'acoes nao-imprimir' },
        botaoIcone('imprimir', 'Imprimir', () => window.print(), 'secundario'))),
    ehTi() ? null : criar('p', { classe: 'detalhe' }, 'Mostrando as ações feitas por Admins.'),
    tabela(['Quando', 'Quem', 'Perfil', 'O que fez'], linhas, 'Nenhuma alteração registrada.')
  ];
}
