async function telaTi() {
  const [sistema, contas] = await Promise.all([pedir('sistema'), pedir('usuarios')]);
  return [
    criar('h1', {}, 'Área do TI'),
    secaoContas(contas),
    secaoHospitais(),
    secaoDados(),
    secaoSistema(sistema)
  ];
}

function secaoContas(contas) {
  const linhas = contas.sort(porNome).map(conta => criar('tr', {},
    criar('td', {}, conta.nome, ' ', conta.pediuSenha ? etiqueta('Pediu senha nova', 'atencao') : null),
    criar('td', {}, conta.login),
    criar('td', {}, PERFIS[conta.perfil]),
    criar('td', { classe: 'botoes' },
      botao('Editar', () => formularioConta(conta), 'link'),
      conta.id === usuario.id ? null : botao('Excluir', () => confirmarExclusao(conta.nome, async () => {
        await pedir('excluirUsuario', conta.id);
        mostrarTela();
      }), 'link'))));

  return criar('section', {},
    criar('div', { classe: 'cabecalho' },
      criar('h2', {}, 'Contas'),
      botaoIcone('mais', 'Adicionar conta', () => formularioConta({ perfil: 'visualizador' }))),
    tabela(['Nome', 'Usuário', 'Perfil', ''], linhas, ''),
    criar('p', {}, 'Para atender um pedido, edite a conta, crie uma senha nova e avise a pessoa.'),
    botaoIcone('chave', 'Gerar novo código de recuperação', () => abrirJanela({
      titulo: 'Gerar novo código',
      texto: 'O código anterior da sua conta deixa de funcionar.',
      confirmar: 'Gerar',
      salvar: async () => {
        const codigo = await pedir('novoCodigo');
        setTimeout(() => mostrarCodigo(codigo));
      }
    }), 'secundario'));
}

function formularioConta(conta) {
  abrirJanela({
    titulo: conta.id ? 'Editar conta' : 'Adicionar conta',
    valores: conta,
    campos: [
      { nome: 'nome', rotulo: 'Nome', max: 60 },
      { nome: 'login', rotulo: 'Usuário', max: 30 },
      { nome: 'perfil', rotulo: 'Perfil', tipo: 'opcao', opcoes: PERFIS },
      { nome: 'senha', rotulo: conta.id ? 'Nova senha (deixe vazio para manter)' : 'Senha (mínimo de 8 caracteres)', tipo: 'senha' }
    ],
    salvar: async dados => {
      const salvo = await pedir('salvarUsuario', dados);
      if (salvo.id === usuario.id) await abrirApp(salvo);
      else mostrarTela();
    }
  });
}

function secaoHospitais() {
  const linhas = [...db.hospitais].sort(porNome).map(hospital => criar('tr', {},
    criar('td', {}, hospital.nome),
    criar('td', {}, etiquetaHospital(hospital.status)),
    criar('td', { classe: 'botoes' },
      botao('Editar', () => formularioHospital(hospital), 'link'),
      botao('Excluir', () =>
        confirmarExclusao(hospital.nome, () => excluirRegistro('hospitais', hospital.id)), 'link'))));

  return criar('section', {},
    criar('div', { classe: 'cabecalho' },
      criar('h2', {}, 'Hospitais'),
      botaoIcone('mais', 'Adicionar hospital', () => formularioHospital({}))),
    tabela(['Nome', 'Situação', ''], linhas, 'Nenhum hospital cadastrado.'));
}

function formularioHospital(hospital) {
  abrirJanela({
    titulo: hospital.id ? 'Editar hospital' : 'Adicionar hospital',
    valores: hospital,
    campos: [
      { nome: 'nome', rotulo: 'Nome', max: 80 },
      { nome: 'status', rotulo: 'Situação', tipo: 'opcao', opcoes: STATUS_HOSPITAL }
    ],
    salvar: dados => salvarRegistro('hospitais', dados)
  });
}

function secaoDados() {
  return criar('section', {},
    criar('h2', {}, 'Dados'),
    criar('div', { classe: 'acoes' },
      botao('Exportar backup', () => tentar(async () => {
        if (await pedir('exportarBackup')) avisar('Backup salvo.');
      }), 'secundario'),
      botao('Importar backup', () => abrirJanela({
        titulo: 'Importar backup',
        texto: 'Os cadastros atuais serão trocados pelos do arquivo. As contas não mudam, e um backup do estado atual é feito antes.',
        confirmar: 'Escolher arquivo',
        salvar: async () => {
          if (!await pedir('importarBackup')) return;
          await recarregar();
          mostrarTela();
          avisar('Backup importado.');
        }
      }), 'secundario'),
      botao('Carregar dados fictícios', () => abrirJanela({
        titulo: 'Carregar dados fictícios',
        texto: 'Todos os cadastros atuais serão trocados pelos de demonstração. As contas não mudam, e um backup é feito antes.',
        confirmar: 'Carregar',
        perigo: true,
        salvar: async () => {
          await pedir('carregarExemplo');
          await recarregar();
          mostrarTela();
          avisar('Dados fictícios carregados.');
        }
      }), 'secundario'),
      botao('Mudar pasta de dados', () => tentar(async () => {
        if (await pedir('escolherPasta')) iniciar();
      }), 'secundario'),
      botao('Limpar histórico', () => abrirJanela({
        titulo: 'Limpar histórico',
        texto: 'Todos os registros do histórico serão apagados. Não dá para desfazer.',
        confirmar: 'Limpar',
        perigo: true,
        salvar: async () => {
          await pedir('limparLogs');
          avisar('Histórico limpo.');
        }
      }), 'secundario')));
}

function secaoSistema(info) {
  const itens = [
    ['Versão', info.versao], ['Electron', info.electron], ['Sistema', info.sistema],
    ['Computador', info.computador], ['Memória', info.memoria],
    ['Pasta de dados', info.pasta], ['Backups guardados', info.backups]
  ];
  return criar('section', {},
    criar('h2', {}, 'Sistema'),
    criar('dl', {}, ...itens.flatMap(([nome, valor]) => [criar('dt', {}, nome), criar('dd', {}, valor)])),
    botao('Reiniciar aplicativo', () => tentar(() => pedir('reiniciar')), 'secundario'));
}
