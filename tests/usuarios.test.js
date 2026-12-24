const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { criarUsuarios } = require('../src/main/usuarios');

const senha = 'senha-de-teste';

async function comTi() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'medclin-'));
  const usuarios = criarUsuarios(pasta);
  const { usuario: ti, codigo } = await usuarios.criarPrimeiro({ nome: 'Ana', login: 'Ana', senha });
  return { pasta, usuarios, ti, codigo };
}

test('a senha não aparece no arquivo nem nas respostas', async () => {
  const { pasta, usuarios, ti } = await comTi();
  assert.equal(fs.readFileSync(path.join(pasta, 'usuarios.json'), 'utf8').includes(senha), false);
  assert.deepEqual(Object.keys(ti), ['id', 'nome', 'login', 'perfil']);
  assert.equal(usuarios.listar()[0].hash, undefined);
});

test('entra com a senha certa e recusa a errada', async () => {
  const { usuarios, ti } = await comTi();
  assert.equal((await usuarios.entrar(' ANA ', senha)).id, ti.id);
  await assert.rejects(usuarios.entrar('ana', 'errada'), /incorretos/);
  await assert.rejects(usuarios.entrar('ninguem', senha), /incorretos/);
});

test('bloqueia depois de cinco erros, mesmo com a senha certa', async () => {
  const { usuarios } = await comTi();
  for (let i = 0; i < 5; i++) await assert.rejects(usuarios.entrar('ana', 'errada'), /incorretos/);
  await assert.rejects(usuarios.entrar('ana', senha), /Muitas tentativas/);
});

test('o primeiro acesso só funciona uma vez', async () => {
  const { usuarios } = await comTi();
  await assert.rejects(usuarios.criarPrimeiro({ nome: 'B', login: 'bia', senha }), /já foi configurado/);
});

test('sempre sobra uma conta de TI', async () => {
  const { usuarios, ti } = await comTi();
  await assert.rejects(usuarios.excluir(ti.id), /pelo menos uma conta/);
  await assert.rejects(usuarios.salvar({ ...ti, perfil: 'admin' }), /pelo menos uma conta/);
});

test('não repete usuário e exige senha de oito caracteres', async () => {
  const { usuarios } = await comTi();
  await assert.rejects(usuarios.salvar({ nome: 'X', login: 'ana', perfil: 'admin', senha }), /Já existe/);
  await assert.rejects(usuarios.salvar({ nome: 'X', login: 'xis', perfil: 'admin', senha: '123' }), /8 caracteres/);
});

test('editar sem senha mantém a senha antiga', async () => {
  const { usuarios, ti } = await comTi();
  await usuarios.salvar({ ...ti, nome: 'Ana Maria', senha: '' });
  assert.equal((await usuarios.entrar('ana', senha)).nome, 'Ana Maria');
});

test('o código recupera o acesso uma única vez', async () => {
  const { pasta, usuarios, codigo } = await comTi();
  assert.match(codigo, /^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/);
  assert.equal(fs.readFileSync(path.join(pasta, 'usuarios.json'), 'utf8').includes(codigo), false);

  const { codigo: novo } = await usuarios.recuperar('ana', codigo.toLowerCase().replaceAll('-', ' '), 'outra-senha');
  await usuarios.entrar('ana', 'outra-senha');
  await assert.rejects(usuarios.entrar('ana', senha), /incorretos/);
  await assert.rejects(usuarios.recuperar('ana', codigo, 'mais-uma-senha'), /código incorretos/);
  await usuarios.recuperar('ana', novo, 'mais-uma-senha');
});

test('conta sem código não aceita recuperação e o limite de tentativas vale', async () => {
  const { usuarios } = await comTi();
  await usuarios.salvar({ nome: 'Bia', login: 'bia', perfil: 'admin', senha });
  for (let i = 0; i < 5; i++) {
    await assert.rejects(usuarios.recuperar('bia', '', 'nova-senha-1'), /código incorretos/);
  }
  await assert.rejects(usuarios.recuperar('bia', '', 'nova-senha-1'), /Muitas tentativas/);
});

test('o pedido de senha aparece para o TI e some quando ele resolve', async () => {
  const { usuarios } = await comTi();
  const bia = await usuarios.salvar({ nome: 'Bia', login: 'bia', perfil: 'admin', senha });
  await usuarios.pedirSenha('bia');
  await usuarios.pedirSenha('nao-existe');
  assert.equal(usuarios.listar().find(u => u.id === bia.id).pediuSenha, true);
  await usuarios.salvar({ ...bia, senha: 'senha-nova-1' });
  assert.equal(usuarios.listar().find(u => u.id === bia.id).pediuSenha, false);
});

test('trocar a senha exige a atual', async () => {
  const { usuarios } = await comTi();
  await assert.rejects(usuarios.trocarSenha('ana', 'errada', 'senha-nova-1'), /atual está incorreta/);
  await usuarios.trocarSenha('ana', senha, 'senha-nova-1');
  await usuarios.entrar('ana', 'senha-nova-1');
});
