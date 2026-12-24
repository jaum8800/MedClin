const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, dialog, ipcMain, shell } = require('electron');
const { criarBanco } = require('./banco');
const { criarUsuarios } = require('./usuarios');

const TODOS = ['ti', 'admin', 'visualizador'];
const EDITORES = ['ti', 'admin'];
const SO_TI = ['ti'];

function registrarCanais(configuracao, janela) {
  let sessao = null;

  const banco = () => criarBanco(configuracao.pastaDados());
  const usuarios = () => criarUsuarios(configuracao.pastaDados());

  function responder(canal, tarefa) {
    ipcMain.handle(canal, async (evento, ...argumentos) => {
      try {
        if (evento.sender !== janela().webContents) throw new Error('Origem desconhecida.');
        return { ok: true, dados: await tarefa(...argumentos) };
      } catch (erro) {
        return { ok: false, erro: mensagemDe(erro) };
      }
    });
  }

  // A conta é conferida no arquivo a cada pedido. Se o TI mudar o perfil, vale na hora.
  function protegido(canal, perfis, tarefa) {
    responder(canal, (...argumentos) => {
      const autor = sessao && usuarios().buscar(sessao);
      if (!autor) {
        sessao = null;
        throw new Error('Sua sessão terminou. Entre de novo.');
      }
      if (!perfis.includes(autor.perfil)) throw new Error('Seu perfil não permite esta ação.');
      return tarefa(autor, ...argumentos);
    });
  }

  function conferirEdicao(autor, colecao) {
    if (colecao === 'hospitais' && autor.perfil !== 'ti') {
      throw new Error('Só o TI pode alterar hospitais.');
    }
  }

  responder('server:status', () => ({
    acessivel: configuracao.acessivel(),
    pasta: configuracao.pastaDados()
  }));

  responder('sessao:estado', () => ({
    primeiroAcesso: !usuarios().existeAlgum(),
    usuario: sessao ? usuarios().buscar(sessao) : null
  }));

  function carregarExemplo(autor) {
    const exemplo = path.join(app.getAppPath(), 'exemplo', 'database.json');
    return banco().importar(autor, JSON.parse(fs.readFileSync(exemplo, 'utf8')), 'Carregou os dados fictícios');
  }

  responder('sessao:primeiroAcesso', async dados => {
    const { usuario, codigo } = await usuarios().criarPrimeiro(dados);
    sessao = usuario.id;
    if (dados.comExemplo) await carregarExemplo(usuario);
    return { usuario, codigo };
  });

  responder('sessao:pedirSenha', login => usuarios().pedirSenha(login));

  responder('sessao:recuperar', async (login, codigo, senhaNova) => {
    const resultado = await usuarios().recuperar(login, codigo, senhaNova);
    sessao = resultado.usuario.id;
    banco().registrar(resultado.usuario, 'Recuperou o acesso com o código');
    return resultado;
  });

  protegido('sessao:trocarSenha', TODOS, (autor, atual, nova) =>
    usuarios().trocarSenha(autor.login, atual, nova));

  protegido('users:newCode', SO_TI, autor => usuarios().novoCodigo(autor.id));

  protegido('db:loadExample', SO_TI, autor => carregarExemplo(autor));

  responder('sessao:entrar', async (login, senha) => {
    const usuario = await usuarios().entrar(login, senha);
    sessao = usuario.id;
    return usuario;
  });

  responder('sessao:sair', () => {
    sessao = null;
  });

  protegido('db:load', TODOS, () => banco().ler());

  protegido('db:save', EDITORES, (autor, colecao, registro) => {
    conferirEdicao(autor, colecao);
    return banco().salvar(autor, colecao, registro);
  });

  protegido('db:delete', EDITORES, (autor, colecao, id) => {
    conferirEdicao(autor, colecao);
    return banco().excluir(autor, colecao, id);
  });

  protegido('db:logs', EDITORES, autor => {
    const logs = banco().lerLogs();
    return autor.perfil === 'ti' ? logs : logs.filter(log => log.perfil === 'admin');
  });

  protegido('db:clearLogs', SO_TI, autor => banco().limparLogs(autor));

  protegido('db:exportBackup', SO_TI, async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(janela(), {
      defaultPath: `medclin-backup-${new Date().toLocaleDateString('sv')}.json`,
      filters: [{ name: 'Backup do MedClin', extensions: ['json'] }]
    });
    if (canceled) return false;
    fs.writeFileSync(filePath, JSON.stringify(banco().ler(), null, 2));
    return true;
  });

  protegido('db:importBackup', SO_TI, async autor => {
    const { canceled, filePaths } = await dialog.showOpenDialog(janela(), {
      properties: ['openFile'],
      filters: [{ name: 'Backup do MedClin', extensions: ['json'] }]
    });
    if (canceled) return false;
    let conteudo;
    try {
      conteudo = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
    } catch {
      throw new Error('Este arquivo não é um backup válido do MedClin.');
    }
    await banco().importar(autor, conteudo);
    return true;
  });

  protegido('db:exportCsv', TODOS, async (autor, nome, linhas) => {
    const { canceled, filePath } = await dialog.showSaveDialog(janela(), {
      defaultPath: `${String(nome).replace(/[^\w-]/g, '-')}.csv`,
      filters: [{ name: 'Planilha CSV', extensions: ['csv'] }]
    });
    if (canceled) return false;
    fs.writeFileSync(filePath, montarCsv(linhas));
    return true;
  });

  protegido('users:list', SO_TI, () => usuarios().listar());

  protegido('users:save', SO_TI, async (autor, dados) => {
    const salvo = await usuarios().salvar(dados);
    banco().registrar(autor, `${dados.id ? 'Editou' : 'Criou'} a conta: ${salvo.login}`);
    return salvo;
  });

  protegido('users:delete', SO_TI, async (autor, id) => {
    if (id === autor.id) throw new Error('Você não pode excluir a própria conta.');
    const excluido = await usuarios().excluir(id);
    banco().registrar(autor, `Excluiu a conta: ${excluido.login}`);
  });

  protegido('app:sysinfo', SO_TI, () => ({
    versao: app.getVersion(),
    electron: process.versions.electron,
    sistema: `${os.type()} ${os.release()}`,
    computador: os.hostname(),
    memoria: `${Math.round(os.totalmem() / 1024 ** 3)} GB`,
    pasta: configuracao.pastaDados(),
    backups: banco().contarBackups()
  }));

  protegido('app:restart', SO_TI, () => {
    app.relaunch();
    app.exit();
  });

  // Fica liberado antes do login: um computador novo precisa apontar para a pasta da rede.
  responder('app:chooseFolder', async () => {
    if (sessao && usuarios().buscar(sessao)?.perfil !== 'ti') {
      throw new Error('Seu perfil não permite esta ação.');
    }
    const { canceled, filePaths } = await dialog.showOpenDialog(janela(), {
      title: 'Pasta onde ficam os dados',
      properties: ['openDirectory', 'createDirectory']
    });
    if (canceled) return false;
    configuracao.escolherPasta(filePaths[0]);
    sessao = null;
    return true;
  });

  responder('shell:open', endereco => {
    const url = new URL(endereco);
    if (url.protocol !== 'https:' || !['www.google.com', 'www.gov.br'].includes(url.hostname)) {
      throw new Error('Endereço não permitido.');
    }
    return shell.openExternal(url.href);
  });
}

function mensagemDe(erro) {
  if (['ENOENT', 'EACCES', 'EPERM', 'EBUSY', 'ENOSPC'].includes(erro.code)) {
    return 'Não foi possível acessar a pasta de dados. Verifique a rede e as permissões.';
  }
  return erro.message;
}

// Ponto e vírgula e BOM fazem o Excel em português abrir direto, com acentos.
function montarCsv(linhas) {
  const celula = valor => {
    let texto = String(valor ?? '');
    // Sem o apóstrofo, o Excel executaria um texto que começa com = como fórmula
    if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
    return `"${texto.replace(/"/g, '""')}"`;
  };
  return '\uFEFF' + linhas.map(linha => linha.map(celula).join(';')).join('\r\n');
}

module.exports = { registrarCanais };
