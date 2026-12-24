function telaCredenciadas() {
  const clinicas = [...db.credenciadas].sort(porNome);
  return [
    criar('div', { classe: 'cabecalho' },
      criar('h1', {}, 'Rede credenciada'),
      criar('div', { classe: 'acoes nao-imprimir' },
        podeEditar() ? botaoIcone('mais', 'Adicionar clínica', () => formularioClinica({})) : null,
        botaoIcone('imprimir', 'Imprimir', () => window.print(), 'secundario'),
        botaoIcone('baixar', 'Exportar CSV', () => exportarClinicas(clinicas), 'secundario'))),
    clinicas.length
      ? criar('div', { classe: 'clinicas' }, ...clinicas.map(cartaoClinica))
      : criar('p', { classe: 'vazio' }, 'Nenhuma clínica cadastrada.')
  ];
}

function cartaoClinica(clinica) {
  return criar('article', { classe: 'cartao' },
    criar('div', { classe: 'titulo-cartao' },
      criar('h2', {}, clinica.nome),
      etiqueta(STATUS_CLINICA[clinica.status], clinica.status === 'ativa' ? 'bom' : 'ruim')),
    criar('div', { classe: 'tags' },
      ...clinica.especialidades.map(nome => criar('span', { classe: 'tag' }, nome))),
    clinica.endereco || clinica.regiao ? criar('p', { classe: 'com-icone' }, icone('mapa'),
      [clinica.endereco, clinica.regiao].filter(Boolean).join(', ')) : null,
    clinica.telefone ? criar('p', { classe: 'com-icone' }, icone('telefone'), clinica.telefone) : null,
    criar('div', { classe: 'acoes nao-imprimir' },
      clinica.endereco ? botao('Ver rota no Maps', () => abrirRota(clinica), 'secundario') : null,
      podeEditar() ? botao('Editar', () => formularioClinica(clinica), 'link') : null,
      podeEditar() ? botao('Excluir', () =>
        confirmarExclusao(clinica.nome, () => excluirRegistro('credenciadas', clinica.id)), 'link') : null));
}

function abrirRota(clinica) {
  const destino = encodeURIComponent(`${clinica.endereco}, ${clinica.regiao}`);
  return tentar(() => pedir('abrirLink', `https://www.google.com/maps/dir/?api=1&destination=${destino}`));
}

function formularioClinica(clinica) {
  abrirJanela({
    titulo: clinica.id ? 'Editar clínica' : 'Adicionar clínica',
    valores: { ...clinica, especialidades: (clinica.especialidades || []).join(', ') },
    campos: [
      { nome: 'nome', rotulo: 'Nome', max: 80 },
      { nome: 'especialidades', rotulo: 'Especialidades, separadas por vírgula' },
      { nome: 'endereco', rotulo: 'Endereço', max: 160 },
      { nome: 'regiao', rotulo: 'Região ou cidade', max: 60 },
      { nome: 'telefone', rotulo: 'Telefone', max: 30 },
      { nome: 'status', rotulo: 'Situação', tipo: 'opcao', opcoes: STATUS_CLINICA }
    ],
    salvar: dados => salvarRegistro('credenciadas', {
      ...dados,
      especialidades: dados.especialidades.split(',')
    })
  });
}

function exportarClinicas(clinicas) {
  return exportarCsv('credenciadas', [
    ['Clínica', 'Especialidades', 'Endereço', 'Região', 'Telefone', 'Situação'],
    ...clinicas.map(c => [c.nome, c.especialidades.join(', '), c.endereco, c.regiao, c.telefone,
      STATUS_CLINICA[c.status]])
  ]);
}
