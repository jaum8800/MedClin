const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { lerJson, gravarJson, comTrava } = require('./arquivos');
const { validar, COLECOES } = require('./validar');

const MAX_BACKUPS = 30;
const MAX_LOGS = 500;

const NOME_DA_COLECAO = {
  hospitais: 'hospital',
  medicos: 'médico',
  credenciadas: 'credenciada',
  avisos: 'aviso',
  orientacoes: 'orientação'
};

function bancoVazio() {
  return { hospitais: [], medicos: [], credenciadas: [], avisos: [], orientacoes: [] };
}

function criarBanco(pasta) {
  const arquivo = path.join(pasta, 'database.json');
  const arquivoLogs = path.join(pasta, 'logs.json');
  const pastaBackup = path.join(pasta, 'backup');

  function ler() {
    // Bancos da versão 1.1 não têm orientações nem categoria nos avisos
    const db = { ...bancoVazio(), ...lerJson(arquivo, {}) };
    for (const aviso of db.avisos) aviso.categoria ||= 'aviso';
    return db;
  }

  function lerLogs() {
    return lerJson(arquivoLogs, []);
  }

  function registrar(autor, acao) {
    const logs = lerLogs();
    logs.unshift({
      data: new Date().toISOString(),
      usuario: autor.nome,
      perfil: autor.perfil,
      acao
    });
    gravarJson(arquivoLogs, logs.slice(0, MAX_LOGS));
  }

  function fazerBackup(autor) {
    if (!fs.existsSync(arquivo)) return;
    fs.mkdirSync(pastaBackup, { recursive: true });

    const usuario = autor.nome.replace(/[^\p{L}\p{N}-]/gu, '-');
    const agora = new Date();
    const dois = n => String(n).padStart(2, '0');
    const data = `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
    const hora = [agora.getHours(), agora.getMinutes(), agora.getSeconds()].map(dois).join('-');
    const milesimos = String(agora.getMilliseconds()).padStart(3, '0');
    fs.copyFileSync(arquivo, path.join(pastaBackup, `${usuario}_${data}_${hora}-${milesimos}.json`));

    const antigos = fs.readdirSync(pastaBackup)
      .filter(nome => nome.endsWith('.json'))
      .sort((a, b) => dataDoBackup(b).localeCompare(dataDoBackup(a)))
      .slice(MAX_BACKUPS);
    for (const nome of antigos) fs.rmSync(path.join(pastaBackup, nome), { force: true });
  }

  // O arquivo é relido dentro da trava, então a alteração entra sobre a versão mais nova.
  function alterar(autor, mudanca) {
    return comTrava(pasta, () => {
      const db = ler();
      const { acao, resultado } = mudanca(db);
      fazerBackup(autor);
      gravarJson(arquivo, db);
      registrar(autor, acao);
      return resultado;
    });
  }

  async function salvar(autor, colecao, registro) {
    const limpo = validar(colecao, registro);

    return alterar(autor, db => {
      conferirVinculos(db, colecao, limpo);
      const nome = limpo.nome || limpo.titulo;
      if (colecao === 'orientacoes') limpo.atualizadoEm = new Date().toISOString();

      if (!registro.id) {
        const novo = { id: randomUUID(), versao: 1, ...limpo };
        if (colecao === 'avisos') {
          novo.autor = autor.nome;
          novo.data = new Date().toISOString();
        }
        db[colecao].push(novo);
        return { acao: `Cadastrou ${NOME_DA_COLECAO[colecao]}: ${nome}`, resultado: novo };
      }

      const atual = db[colecao].find(item => item.id === registro.id);
      if (!atual) throw new Error('Este registro foi excluído por outra pessoa.');
      if (atual.versao !== registro.versao) {
        throw new Error('Outra pessoa alterou este registro. Confira os dados novos e edite de novo.');
      }
      Object.assign(atual, limpo, { versao: atual.versao + 1 });
      return { acao: `Editou ${NOME_DA_COLECAO[colecao]}: ${nome}`, resultado: atual };
    });
  }

  async function excluir(autor, colecao, id) {
    if (!COLECOES.includes(colecao)) throw new Error('Tipo de cadastro desconhecido.');

    return alterar(autor, db => {
      const registro = db[colecao].find(item => item.id === id);
      if (!registro) throw new Error('Este registro já foi excluído.');
      if (colecao === 'hospitais' && db.medicos.some(m => m.hospitalId === id)) {
        throw new Error('Este hospital ainda tem médicos. Exclua ou mova os médicos antes.');
      }
      if (colecao === 'credenciadas' && db.medicos.some(m => m.credenciadaId === id)) {
        throw new Error('Há médicos ligados a esta credenciada. Remova o vínculo antes.');
      }
      db[colecao] = db[colecao].filter(item => item.id !== id);
      return { acao: `Excluiu ${NOME_DA_COLECAO[colecao]}: ${registro.nome || registro.titulo}` };
    });
  }

  async function importar(autor, conteudo, acao = 'Importou um backup') {
    const novo = conferirBackup(conteudo);
    return alterar(autor, db => {
      Object.assign(db, novo);
      return { acao };
    });
  }

  function limparLogs(autor) {
    return comTrava(pasta, () => {
      gravarJson(arquivoLogs, []);
      registrar(autor, 'Limpou o histórico');
    });
  }

  function contarBackups() {
    try {
      return fs.readdirSync(pastaBackup).filter(nome => nome.endsWith('.json')).length;
    } catch {
      return 0;
    }
  }

  return { pasta, ler, lerLogs, registrar, salvar, excluir, importar, limparLogs, contarBackups };
}

function dataDoBackup(nome) {
  return nome.split('_').slice(-2).join('_');
}

function conferirVinculos(db, colecao, registro) {
  if (colecao !== 'medicos') return;
  if (!db.hospitais.some(h => h.id === registro.hospitalId)) {
    throw new Error('O hospital escolhido não existe mais.');
  }
  if (registro.credenciadaId && !db.credenciadas.some(c => c.id === registro.credenciadaId)) {
    throw new Error('A credenciada escolhida não existe mais.');
  }
}

function conferirBackup(conteudo) {
  const novo = bancoVazio();
  try {
    for (const colecao of COLECOES) {
      const ids = new Set();
      const lista = colecao === 'orientacoes' ? conteudo[colecao] ?? [] : conteudo[colecao];
      novo[colecao] = lista.map(item => {
        if (typeof item.id !== 'string' || !item.id || ids.has(item.id)) throw new Error('id');
        ids.add(item.id);
        const limpo = { id: item.id, versao: Number(item.versao) || 1, ...validar(colecao, item) };
        if (colecao === 'avisos') {
          limpo.autor = String(item.autor || '');
          limpo.data = new Date(item.data).toISOString();
        }
        if (colecao === 'orientacoes') {
          limpo.atualizadoEm = new Date(item.atualizadoEm).toISOString();
        }
        return limpo;
      });
    }
    novo.medicos.forEach(medico => conferirVinculos(novo, 'medicos', medico));
  } catch {
    throw new Error('Este arquivo não é um backup válido do MedClin.');
  }
  return novo;
}

module.exports = { criarBanco };
