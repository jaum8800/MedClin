const path = require('node:path');
const { randomBytes, randomUUID, scryptSync, timingSafeEqual } = require('node:crypto');
const { lerJson, gravarJson, comTrava } = require('./arquivos');

const PERFIS = ['ti', 'admin', 'visualizador'];
const MAX_TENTATIVAS = 5;
const MINUTOS_BLOQUEIO = 5;
const TAMANHO_MINIMO = 8;

function gerarHash(senha) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(senha, sal, 64).toString('hex')}`;
}

function senhaConfere(senha, guardada) {
  const [sal, hash] = guardada.split(':').map(parte => Buffer.from(parte, 'hex'));
  return timingSafeEqual(scryptSync(senha, sal, 64), hash);
}

function semSenha({ id, nome, login, perfil }) {
  return { id, nome, login, perfil };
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
  if ((senhaObrigatoria || senha) && (senha.length < TAMANHO_MINIMO || senha.length > 128)) {
    throw new Error(`A senha precisa ter pelo menos ${TAMANHO_MINIMO} caracteres.`);
  }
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
      const novo = { id: randomUUID(), ...cadastro, hash: gerarHash(senha) };
      gravarJson(arquivo, [novo]);
      return semSenha(novo);
    });
  }

  function entrar(login, senha) {
    return comTrava(pasta, () => {
      const lista = ler();
      const usuario = lista.find(u => u.login === String(login).trim().toLowerCase());
      if (!usuario) throw new Error('Usuário ou senha incorretos.');

      if (usuario.bloqueadoAte > Date.now()) {
        const minutos = Math.ceil((usuario.bloqueadoAte - Date.now()) / 60000);
        throw new Error(`Muitas tentativas. Tente de novo em ${minutos} min.`);
      }

      if (!senhaConfere(String(senha), usuario.hash)) {
        usuario.tentativas = (usuario.tentativas || 0) + 1;
        if (usuario.tentativas >= MAX_TENTATIVAS) {
          usuario.bloqueadoAte = Date.now() + MINUTOS_BLOQUEIO * 60000;
          usuario.tentativas = 0;
        }
        gravarJson(arquivo, lista);
        throw new Error('Usuário ou senha incorretos.');
      }

      if (usuario.tentativas || usuario.bloqueadoAte) {
        delete usuario.tentativas;
        delete usuario.bloqueadoAte;
        gravarJson(arquivo, lista);
      }
      return semSenha(usuario);
    });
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
      }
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

  return { existeAlgum, buscar, criarPrimeiro, entrar, salvar, excluir, listar: () => ler().map(semSenha) };
}

function exigirUmTi(lista) {
  if (!lista.some(u => u.perfil === 'ti')) {
    throw new Error('O sistema precisa ter pelo menos uma conta de TI.');
  }
}

module.exports = { criarUsuarios };
