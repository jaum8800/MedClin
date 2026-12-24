const campoBusca = document.getElementById('busca');

function telaBusca() {
  const termo = campoBusca.value;
  const medicos = db.medicos.filter(m =>
    contem([m.nome, m.especialidade, nomeDoHospital(m.hospitalId), nomeDaClinica(m.credenciadaId)].join(' '), termo));
  const clinicas = db.credenciadas.filter(c =>
    contem([c.nome, c.regiao, c.endereco, ...c.especialidades].join(' '), termo)).sort(porNome);

  const orientacoes = db.orientacoes.filter(o =>
    contem([o.titulo, o.resumo, o.informar].join(' '), termo)).sort(porTitulo);

  return [
    criar('h1', {}, `Resultados para "${termo.trim()}"`),
    criar('h2', {}, `Médicos (${medicos.length})`),
    tabelaMedicos(medicos, true),
    criar('h2', {}, `Clínicas (${clinicas.length})`),
    clinicas.length
      ? criar('div', { classe: 'clinicas' }, ...clinicas.map(cartaoClinica))
      : criar('p', { classe: 'vazio' }, 'Nenhuma clínica encontrada.'),
    criar('h2', {}, `Orientações (${orientacoes.length})`),
    orientacoes.length
      ? criar('div', { classe: 'orientacoes' }, ...orientacoes.map(cartaoOrientacao))
      : criar('p', { classe: 'vazio' }, 'Nenhuma orientação encontrada.')
  ];
}

campoBusca.addEventListener('input', () => mostrarTela());
