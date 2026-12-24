let hospitalEscolhido = '';
let filtroEncaixe = false;
let filtroEspecialidade = '';

const COLUNAS_MEDICO = [
  { campo: 'nome', titulo: 'Médico', max: 80 },
  { campo: 'especialidade', titulo: 'Especialidade', max: 60 },
  { campo: 'faixaEtaria', titulo: 'Faixa etária', max: 40 },
  { campo: 'encaixe', titulo: 'Encaixe', opcoes: ENCAIXE },
  { campo: 'exigencia', titulo: 'Exige', opcoes: EXIGENCIA },
  { campo: 'observacao', titulo: 'Observação', max: 300 }
];

function abrirMedicos(hospitalId, soEncaixe) {
  hospitalEscolhido = hospitalId;
  filtroEncaixe = soEncaixe;
  filtroEspecialidade = '';
  irPara('medicos');
}

function telaMedicos() {
  if (!db.hospitais.some(h => h.id === hospitalEscolhido)) {
    hospitalEscolhido = [...db.hospitais].sort(porNome)[0]?.id || '';
  }
  if (!hospitalEscolhido) {
    return [criar('h1', {}, 'Médicos'),
      criar('p', { classe: 'vazio' }, ehTi()
        ? 'Cadastre um hospital na área do TI para começar.'
        : 'Nenhum hospital cadastrado. Fale com o TI.')];
  }

  const hospital = db.hospitais.find(h => h.id === hospitalEscolhido);
  const seletor = criar('select', { id: 'hospital' },
    ...[...db.hospitais].sort(porNome).map(h => criar('option', { value: h.id }, h.nome)));
  seletor.value = hospitalEscolhido;
  seletor.addEventListener('change', () => {
    hospitalEscolhido = seletor.value;
    filtroEspecialidade = '';
    mostrarTela();
  });

  const encaixe = criar('input', { type: 'checkbox', id: 'so-encaixe', checked: filtroEncaixe });
  encaixe.addEventListener('change', () => {
    filtroEncaixe = encaixe.checked;
    mostrarTela();
  });

  const doHospital = db.medicos.filter(m => m.hospitalId === hospitalEscolhido);
  const nomes = [...new Set(doHospital.map(m => m.especialidade))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  if (!nomes.includes(filtroEspecialidade)) filtroEspecialidade = '';
  const especialidade = criar('select', { id: 'especialidade' },
    criar('option', { value: '' }, 'Todas'),
    ...nomes.map(nome => criar('option', { value: nome }, nome)));
  especialidade.value = filtroEspecialidade;
  especialidade.addEventListener('change', () => {
    filtroEspecialidade = especialidade.value;
    mostrarTela();
  });

  const medicos = doHospital.filter(m =>
    (!filtroEncaixe || m.encaixe === 'sim') && (!filtroEspecialidade || m.especialidade === filtroEspecialidade));

  return [
    cabecalhoMedicos('Médicos', `medicos ${hospital.nome}`, medicos, { hospitalId: hospitalEscolhido }),
    criar('p', { classe: 'so-impressao' }, `${hospital.nome}, ${STATUS_HOSPITAL[hospital.status]}`),
    criar('div', { classe: 'filtros' },
      criar('label', {}, 'Hospital', seletor),
      criar('label', {}, 'Especialidade', especialidade),
      etiquetaHospital(hospital.status),
      criar('label', { classe: 'caixa' }, encaixe, 'Só com encaixe')),
    tabelaMedicos(medicos, false)
  ];
}

function telaCirurgioes() {
  const cirurgioes = db.medicos.filter(m => m.cirurgiao);
  return [
    cabecalhoMedicos('Cirurgiões', 'cirurgioes', cirurgioes, { cirurgiao: true }),
    tabelaMedicos(cirurgioes, true)
  ];
}

function cabecalhoMedicos(titulo, arquivo, medicos, valores) {
  return criar('div', { classe: 'cabecalho' },
    criar('h1', {}, titulo),
    criar('div', { classe: 'acoes nao-imprimir' },
      podeEditar() && db.hospitais.length
        ? botaoIcone('mais', 'Adicionar médico', () => formularioMedico(valores)) : null,
      botaoIcone('imprimir', 'Imprimir', () => window.print(), 'secundario'),
      botaoIcone('baixar', 'Exportar CSV', () => exportarMedicos(arquivo, medicos), 'secundario')));
}

function tabelaMedicos(medicos, comHospital) {
  const titulos = COLUNAS_MEDICO.map(coluna => coluna.titulo);
  titulos.splice(2, 0, 'Vínculo');
  if (comHospital) titulos.unshift('Hospital');
  if (podeEditar()) titulos.push('');

  const linhas = [...medicos].sort(porNome).map(medico => {
    const celulas = COLUNAS_MEDICO.map(coluna => celulaMedico(medico, coluna));
    celulas.splice(2, 0, criar('td', {}, nomeDaClinica(medico.credenciadaId) || 'Próprio'));
    if (comHospital) celulas.unshift(criar('td', {}, nomeDoHospital(medico.hospitalId)));
    if (podeEditar()) {
      celulas.push(criar('td', { classe: 'nao-imprimir botoes' },
        criar('button', { type: 'button', classe: 'link', 'aria-label': `Editar ${medico.nome}`,
          aoClicar: () => formularioMedico(medico) }, 'Editar'),
        criar('button', { type: 'button', classe: 'link', 'aria-label': `Excluir ${medico.nome}`,
          aoClicar: () => confirmarExclusao(medico.nome, () => excluirRegistro('medicos', medico.id)) }, 'Excluir')));
    }
    return criar('tr', {}, ...celulas);
  });
  return tabela(titulos, linhas, 'Nenhum médico encontrado.');
}

function celulaMedico(medico, coluna) {
  const valor = medico[coluna.campo];
  const texto = coluna.opcoes ? coluna.opcoes[valor] : valor;
  let mostrar = texto;
  if (coluna.campo === 'encaixe') {
    mostrar = etiqueta(texto, { sim: 'bom', nao: 'ruim', consultar: 'atencao' }[valor]);
  } else if (coluna.campo === 'nome') {
    mostrar = criar('span', { classe: 'pessoa' },
      criar('span', { classe: 'avatar nao-imprimir', 'aria-hidden': 'true' }, iniciais(valor)),
      criar('strong', {}, valor));
  }

  if (!podeEditar()) return criar('td', {}, mostrar);

  const celula = criar('td', { classe: 'editavel' });
  celula.append(criar('button', {
    type: 'button',
    title: 'Clique para editar',
    'aria-label': `${coluna.titulo} de ${medico.nome}: ${texto || 'vazio'}. Editar`,
    aoClicar: () => editarCelula(celula, medico, coluna)
  }, mostrar));
  return celula;
}

function editarCelula(celula, medico, coluna) {
  const original = [...celula.childNodes];
  const valor = medico[coluna.campo];
  let campo;
  if (coluna.opcoes) {
    campo = criar('select', {},
      ...Object.entries(coluna.opcoes).map(([chave, texto]) => criar('option', { value: chave }, texto)));
    campo.value = valor;
  } else {
    campo = criar('input', { type: 'text', value: valor, maxLength: coluna.max });
  }
  campo.setAttribute('aria-label', coluna.titulo);
  campo.dataset.editando = '';

  let terminou = false;
  async function terminar(salvar) {
    if (terminou) return;
    terminou = true;
    if (!salvar || campo.value.trim() === valor) {
      celula.replaceChildren(...original);
      return;
    }
    campo.disabled = true;
    delete campo.dataset.editando;
    await tentar(async () => {
      await salvarRegistro('medicos', { ...medico, [coluna.campo]: campo.value });
      avisar('Salvo.');
    });
  }

  campo.addEventListener('keydown', evento => {
    if (evento.key === 'Enter') terminar(true);
    if (evento.key === 'Escape') terminar(false);
  });
  campo.addEventListener('blur', () => terminar(true));
  celula.replaceChildren(campo);
  campo.focus();
  campo.select?.();
}

function formularioMedico(valores) {
  const hospitais = Object.fromEntries([...db.hospitais].sort(porNome).map(h => [h.id, h.nome]));
  const vinculos = [['', 'Próprio da unidade'], ...[...db.credenciadas].sort(porNome).map(c => [c.id, c.nome])];

  abrirJanela({
    titulo: valores.id ? 'Editar médico' : 'Adicionar médico',
    valores,
    campos: [
      { nome: 'nome', rotulo: 'Nome', max: 80 },
      { nome: 'especialidade', rotulo: 'Especialidade', max: 60 },
      { nome: 'hospitalId', rotulo: 'Hospital', tipo: 'opcao', opcoes: hospitais },
      { nome: 'credenciadaId', rotulo: 'Vínculo', tipo: 'opcao', opcoes: Object.fromEntries(vinculos) },
      { nome: 'faixaEtaria', rotulo: 'Faixa etária', max: 40 },
      { nome: 'encaixe', rotulo: 'Encaixe', tipo: 'opcao', opcoes: ENCAIXE },
      { nome: 'exigencia', rotulo: 'O paciente precisa de', tipo: 'opcao', opcoes: EXIGENCIA },
      { nome: 'cirurgiao', rotulo: 'É cirurgião', tipo: 'booleano' },
      { nome: 'observacao', rotulo: 'Observação', tipo: 'longo', max: 300 }
    ],
    salvar: dados => salvarRegistro('medicos', dados)
  });
}

function exportarMedicos(nome, medicos) {
  const linhas = [...medicos].sort(porNome).map(m => [
    nomeDoHospital(m.hospitalId), m.nome, m.especialidade, nomeDaClinica(m.credenciadaId) || 'Próprio',
    m.faixaEtaria, ENCAIXE[m.encaixe], EXIGENCIA[m.exigencia], m.cirurgiao ? 'Sim' : 'Não', m.observacao
  ]);
  linhas.unshift(['Hospital', 'Médico', 'Especialidade', 'Vínculo', 'Faixa etária', 'Encaixe', 'Exige',
    'Cirurgião', 'Observação']);
  return exportarCsv(nome, linhas);
}

function exportarCsv(nome, linhas) {
  return tentar(async () => {
    if (await pedir('exportarCsv', semAcento(nome), linhas)) avisar('Planilha salva.');
  });
}
