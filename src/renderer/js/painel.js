async function telaPainel() {
  const pedidos = ehTi() ? (await pedir('usuarios')).filter(conta => conta.pediuSenha) : [];
  const comEncaixe = db.medicos.filter(m => m.encaixe === 'sim').length;
  const ativas = db.credenciadas.filter(c => c.status === 'ativa').length;
  const parados = db.hospitais.filter(h => h.status === 'manutencao');

  return [
    criar('div', {},
      criar('h1', {}, `${saudacao()}, ${usuario.nome.split(' ')[0]}`),
      criar('p', { classe: 'detalhe data' },
        new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))),
    parados.length ? criar('p', { classe: 'alerta', role: 'alert' }, icone('alerta'),
      `Fora de operação: ${parados.map(h => h.nome).join(', ')}.`) : null,
    pedidos.length ? criar('div', { classe: 'pedido' }, icone('chave'),
      criar('span', {}, `Pediu senha nova: ${pedidos.map(conta => conta.nome).join(', ')}.`),
      botao('Resolver', () => irPara('ti'), 'secundario')) : null,
    criar('div', { classe: 'numeros' },
      numero('medicos', db.medicos.length, 'médicos', () => abrirMedicos(hospitalEscolhido, false)),
      numero('encaixe', comEncaixe, 'com encaixe', () => abrirMedicos(hospitalEscolhido, true)),
      numero('credenciadas', ativas, 'credenciadas ativas', () => irPara('credenciadas')),
      numero('orientacoes', db.orientacoes.length, 'orientações', () => irPara('orientacoes'))),
    criar('div', { classe: 'colunas' },
      criar('section', {},
        criar('h2', {}, 'Hospitais'),
        db.hospitais.length
          ? criar('div', { classe: 'hospitais' }, ...[...db.hospitais].sort(porNome).map(cartaoHospital))
          : criar('p', { classe: 'vazio' }, 'Nenhum hospital cadastrado.')),
      criar('section', {},
        criar('div', { classe: 'cabecalho' },
          criar('h2', {}, 'Mural da equipe'),
          botao('Ver todos', () => irPara('avisos'), 'link')),
        db.avisos.length
          ? criar('div', { classe: 'mural' }, ...avisosEmOrdem().slice(0, 4).map(aviso => cartaoAviso(aviso, false)))
          : criar('p', { classe: 'vazio' }, 'Nenhum aviso.')))
  ];
}

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 5 || hora >= 18) return 'Boa noite';
  return hora < 12 ? 'Bom dia' : 'Boa tarde';
}

function numero(desenho, valor, texto, aoClicar) {
  return criar('button', { type: 'button', classe: 'numero', aoClicar },
    icone(desenho), criar('strong', {}, valor), criar('span', {}, texto));
}

function cartaoHospital(hospital) {
  const medicos = db.medicos.filter(m => m.hospitalId === hospital.id);
  const encaixes = medicos.filter(m => m.encaixe === 'sim').length;
  return criar('button', { type: 'button', classe: 'hospital', aoClicar: () => abrirMedicos(hospital.id, false) },
    icone('hospital'),
    criar('span', { classe: 'nome-hospital' },
      criar('strong', {}, hospital.nome),
      criar('span', { classe: 'detalhe' }, `${medicos.length} médicos, ${encaixes} com encaixe`)),
    etiquetaHospital(hospital.status));
}

function etiquetaHospital(status) {
  const tipos = { operacional: 'bom', lotado: 'atencao', manutencao: 'ruim' };
  return etiqueta(STATUS_HOSPITAL[status], tipos[status]);
}
