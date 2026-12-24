const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { criarBanco } = require('../src/main/banco');

const autor = { nome: 'Ana TI', perfil: 'ti' };

function novoBanco() {
  return criarBanco(fs.mkdtempSync(path.join(os.tmpdir(), 'medclin-')));
}

function medico(hospitalId, extra = {}) {
  return { hospitalId, nome: 'Dra. Teste', especialidade: 'Pediatria', ...extra };
}

test('cadastra, edita e registra no histórico', async () => {
  const banco = novoBanco();
  const hospital = await banco.salvar(autor, 'hospitais', { nome: 'Hospital A' });
  await banco.salvar(autor, 'hospitais', { ...hospital, status: 'lotado' });

  assert.equal(banco.ler().hospitais[0].status, 'lotado');
  assert.deepEqual(banco.lerLogs().map(l => l.acao),
    ['Editou hospital: Hospital A', 'Cadastrou hospital: Hospital A']);
});

test('duas edições do mesmo registro: a segunda é recusada', async () => {
  const banco = novoBanco();
  const hospital = await banco.salvar(autor, 'hospitais', { nome: 'Hospital A' });
  const copia = { ...hospital };
  await banco.salvar(autor, 'hospitais', { ...hospital, nome: 'Primeira' });

  await assert.rejects(banco.salvar(autor, 'hospitais', { ...copia, nome: 'Segunda' }), /Outra pessoa/);
  assert.equal(banco.ler().hospitais[0].nome, 'Primeira');
});

test('cadastros ao mesmo tempo não se perdem', async () => {
  const banco = novoBanco();
  const outroComputador = criarBanco(banco.pasta);
  await Promise.all(Array.from({ length: 20 }, (_, i) =>
    (i % 2 ? banco : outroComputador).salvar(autor, 'hospitais', { nome: `Hospital ${i}` })));
  assert.equal(banco.ler().hospitais.length, 20);
});

test('guarda no máximo 30 backups e 500 registros de histórico', async () => {
  const banco = novoBanco();
  const muitos = Array.from({ length: 500 }, () => ({ acao: 'antiga', perfil: 'ti' }));
  fs.writeFileSync(path.join(banco.pasta, 'logs.json'), JSON.stringify(muitos));
  for (let i = 0; i < 35; i++) await banco.salvar(autor, 'hospitais', { nome: `Hospital ${i}` });

  assert.ok(banco.contarBackups() <= 30);
  assert.equal(banco.lerLogs().length, 500);
  assert.equal(banco.lerLogs()[0].acao, 'Cadastrou hospital: Hospital 34');
});

test('não exclui hospital nem credenciada em uso', async () => {
  const banco = novoBanco();
  const hospital = await banco.salvar(autor, 'hospitais', { nome: 'Hospital A' });
  const clinica = await banco.salvar(autor, 'credenciadas', { nome: 'Clínica A' });
  const m = await banco.salvar(autor, 'medicos', medico(hospital.id, { credenciadaId: clinica.id }));

  await assert.rejects(banco.excluir(autor, 'hospitais', hospital.id), /ainda tem médicos/);
  await assert.rejects(banco.excluir(autor, 'credenciadas', clinica.id), /médicos ligados/);
  await banco.excluir(autor, 'medicos', m.id);
  await banco.excluir(autor, 'hospitais', hospital.id);
  assert.equal(banco.ler().hospitais.length, 0);
});

test('recusa campos inválidos e ignora campos desconhecidos', async () => {
  const banco = novoBanco();
  await assert.rejects(banco.salvar(autor, 'hospitais', { nome: '  ' }), /Preencha/);
  await assert.rejects(banco.salvar(autor, 'hospitais', { nome: 'A', status: 'x' }), /inválido/);
  await assert.rejects(banco.salvar(autor, 'medicos', medico('nao-existe')), /hospital escolhido/);
  await assert.rejects(banco.salvar(autor, '__proto__', {}), /desconhecido/);
  const salvo = await banco.salvar(autor, 'hospitais', { nome: 'A', extra: 1 });
  assert.equal(salvo.extra, undefined);
});

test('arquivo danificado não é sobrescrito', async () => {
  const banco = novoBanco();
  const arquivo = path.join(banco.pasta, 'database.json');
  fs.writeFileSync(arquivo, '{ quebrado');
  await assert.rejects(banco.salvar(autor, 'hospitais', { nome: 'A' }), /danificado/);
  assert.equal(fs.readFileSync(arquivo, 'utf8'), '{ quebrado');
  assert.equal(fs.existsSync(path.join(banco.pasta, '.trava')), false);
});

test('importa o exemplo e recusa backup inválido', async () => {
  const banco = novoBanco();
  await banco.importar(autor, require('../exemplo/database.json'));
  const total = banco.ler().medicos.length;
  assert.ok(total >= 40);
  await assert.rejects(banco.importar(autor, { hospitais: [] }), /backup válido/);
  await assert.rejects(banco.importar(autor, null), /backup válido/);
  assert.equal(banco.ler().medicos.length, total);
});

test('abre e importa dados da versão 1.1', async () => {
  const banco = novoBanco();
  const antigo = {
    hospitais: [], medicos: [], credenciadas: [],
    avisos: [{ id: 'a1', versao: 1, titulo: 'Oi', mensagem: 'Teste', autor: 'Ana', data: '2026-12-01T12:00:00.000Z' }]
  };
  fs.writeFileSync(path.join(banco.pasta, 'database.json'), JSON.stringify(antigo));
  assert.deepEqual(banco.ler().orientacoes, []);
  assert.equal(banco.ler().avisos[0].categoria, 'aviso');
  await banco.importar(autor, antigo);
});

test('orientação só aceita link do gov.br', async () => {
  const banco = novoBanco();
  const base = { titulo: 'Dengue', resumo: 'Texto' };
  await assert.rejects(banco.salvar(autor, 'orientacoes', { ...base, link: 'https://exemplo.com' }), /gov\.br/);
  await assert.rejects(banco.salvar(autor, 'orientacoes', { ...base, link: 'https://www.gov.br.golpe.com/' }), /gov\.br/);
  const salva = await banco.salvar(autor, 'orientacoes', { ...base, link: 'https://www.gov.br/saude' });
  assert.ok(salva.atualizadoEm);
});
