const path = require('node:path');
const { randomBytes, randomUUID, scryptSync, timingSafeEqual } = require('node:crypto');
const { lerJson, gravarJson, comTrava } = require('./arquivos');

const PERFIS = ['ti', 'admin', 'visualizador'];
const MAX_TENTATIVAS = 5;
const MINUTOS_BLOQUEIO = 5;
const TAMANHO_MINIMO = 8;
// Sem I, O, 0 e 1, que se confundem no papel
const LETRAS_DO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function gerarHash(senha) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(senha, sal, 64).toString('hex')}`;
}

function senhaConfere(senha, guardada) {
  const [sal, hash] = guardada.split(':').map(parte => Buffer.from(parte, 'hex'));
  return timingSafeEqual(scryptSync(senha, sal, 64), hash);
}

function gerarCodigo() {
  const letras = [...randomBytes(20)].map(byte => LETRAS_DO_CODIGO[byte % 32]).join('');
  return letras.match(/.{5}/g).join('-');
}

function limparCodigo(codigo) {
  return String(codigo).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function semSenha({ id, nome, login, perfil }) {
  return { id, nome, login, perfil };
}

function conferirSenhaNova(senha) {
  if (senha.length < TAMANHO_MINIMO || senha.length > 128) {
    throw new Error(`A senha precisa ter pelo menos ${TAMANHO_MINIMO} caracteres.`);
  }
}

function conferirCadastro(dados, senhaObrigatoria) {
  const nome = String(dados.nome ?? '').trim();
  const login = String(dados.login ?? '').trim().toLowerCase();
  const senha = String(dados.senha ?? '');

  if (!nome || nome.length > 60) throw new Error('Informe um nome de até 60 caracteres.');
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) {
    throw new Error('O usuário deve ter de 3 a 30 letras sem acento, números, ponto ou hífen.');
  }
  if (!PERFIS.includes(dados.perfil)) throw new Error('Escolha um perfil de acesso.');
  if (senhaObrigatoria || senha) conferirSenhaNova(senha);
  return { nome, login, perfil: dados.perfil, senha };
}

function criarUsuarios(pasta) {
  const arquivo = path.join(pasta, 'usuarios.json');
  const ler = () => lerJson(arquivo, []);

  function existeAlgum() {
    return ler().length > 0;
  }

  function buscar(id) {
    const usuario = ler().find(u => u.id === id);
    return usuario ? semSenha(usuario) : null;
  }

  async function criarPrimeiro(dados) {
    const { senha, ...cadastro } = conferirCadastro({ ...dados, perfil: 'ti' }, true);
    return comTrava(pasta, () => {
      if (existeAlgum()) throw new Error('O sistema já foi configurado. Entre com seu usuário.');
      const codigo = gerarCodigo();
      const novo = {
        id: randomUUID(),
        ...cadastro,
        hash: gerarHash(senha),
        codigoHash: gerarHash(limparCodigo(codigo))
      };
      gravarJson(arquivo, [novo]);
      return { usuario: semSenha(novo), codigo };
    });
  }

  function achar(lista, login) {
    return lista.find(u => u.login === String(login).trim().toLowerCase());
  }

  // Login e código de recuperação dividem o mesmo limite de tentativas.
  function conferirComLimite(login, campo, segredo, mensagem, aoAcertar) {
    return comTrava(pasta, () => {
      const lista = ler();
      const usuario = achar(lista, login);
      if (!usuario) throw new Error(mensagem);

      if (usuario.bloqueadoAte > Date.now()) {
        const minutos = Math.ceil((usuario.bloqueadoAte - Date.now()) / 60000);
        throw new Error(`Muitas tentativas. Tente de novo em ${minutos} min.`);
      }

      if (!usuario[campo] || !senhaConfere(segredo, usuario[campo])) {
        usuario.tentativas = (usuario.tentativas || 0) + 1;
        if (usuario.tentativas >= MAX_TENTATIVAS) {
          usuario.bloqueadoAte = Date.now() + MINUTOS_BLOQUEIO * 60000;
          usuario.tentativas = 0;
        }
        gravarJson(arquivo, lista);
        throw new Error(mensagem);
      }

      delete usuario.tentativas;
      delete usuario.bloqueadoAte;
      const resultado = aoAcertar(usuario);
      gravarJson(arquivo, lista);
      return resultado;
    });
  }

  function entrar(login, senha) {
    return conferirComLimite(login, 'hash', String(senha), 'Usuário ou senha incorretos.', usuario => {
      delete usuario.pediuSenha;
      return semSenha(usuario);
    });
  }

  // O código vale uma vez. Quem usa recebe um novo.
  async function recuperar(login, codigo, senhaNova) {
    conferirSenhaNova(String(senhaNova));
    return conferirComLimite(login, 'codigoHash', limparCodigo(codigo), 'Usuário ou código incorretos.', usuario => {
      const novoCodigo = gerarCodigo();
      usuario.hash = gerarHash(String(senhaNova));
      usuario.codigoHash = gerarHash(limparCodigo(novoCodigo));
      delete usuario.pediuSenha;
      return { usuario: semSenha(usuario), codigo: novoCodigo };
    });
  }

  // Não diz se o usuário existe, para ninguém descobrir contas por aqui.
  function pedirSenha(login) {
    return comTrava(pasta, () => {
      const lista = ler();
      const usuario = achar(lista, login);
      if (!usuario) return;
      usuario.pediuSenha = true;
      gravarJson(arquivo, lista);
    });
  }

  async function trocarSenha(login, atual, nova) {
    conferirSenhaNova(String(nova));
    return conferirComLimite(login, 'hash', String(atual), 'A senha atual está incorreta.', usuario => {
      usuario.hash = gerarHash(String(nova));
    });
  }

  function novoCodigo(id) {
    return comTrava(pasta, () => {
      const lista = ler();
      const codigo = gerarCodigo();
      lista.find(u => u.id === id).codigoHash = gerarHash(limparCodigo(codigo));
      gravarJson(arquivo, lista);
      return codigo;
    });
  }

  function listar() {
    return ler().map(u => ({ ...semSenha(u), pediuSenha: Boolean(u.pediuSenha) }));
  }

  async function salvar(dados) {
    const { senha, ...cadastro } = conferirCadastro(dados, !dados.id);
    return comTrava(pasta, () => {
      const lista = ler();
      if (lista.some(u => u.login === cadastro.login && u.id !== dados.id)) {
        throw new Error('Já existe alguém com esse usuário.');
      }

      let usuario = lista.find(u => u.id === dados.id);
      if (dados.id && !usuario) throw new Error('Esta conta foi excluída.');
      if (!usuario) {
        usuario = { id: randomUUID() };
        lista.push(usuario);
      }
      Object.assign(usuario, cadastro);
      if (senha) {
        usuario.hash = gerarHash(senha);
        delete usuario.tentativas;
        delete usuario.bloqueadoAte;
        delete usuario.pediuSenha;
      }
      if (cadastro.perfil !== 'ti') delete usuario.codigoHash;
      exigirUmTi(lista);
      gravarJson(arquivo, lista);
      return semSenha(usuario);
    });
  }

  async function excluir(id) {
    return comTrava(pasta, () => {
      const lista = ler();
      const usuario = lista.find(u => u.id === id);
      if (!usuario) throw new Error('Esta conta já foi excluída.');
      const restantes = lista.filter(u => u.id !== id);
      exigirUmTi(restantes);
      gravarJson(arquivo, restantes);
      return semSenha(usuario);
    });
  }

  return {
    existeAlgum, buscar, criarPrimeiro, entrar, recuperar, pedirSenha, trocarSenha, novoCodigo,
    salvar, excluir, listar
  };
}

function exigirUmTi(lista) {
  if (!lista.some(u => u.perfil === 'ti')) {
    throw new Error('O sistema precisa ter pelo menos uma conta de TI.');
  }
}

module.exports = { criarUsuarios };
