// Monta elementos sem innerHTML, então um nome com < ou > nunca vira código.
function criar(tag, opcoes = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [nome, valor] of Object.entries(opcoes)) {
    if (nome === 'classe') el.className = valor;
    else if (nome === 'aoClicar') el.addEventListener('click', valor);
    else if (nome in el) el[nome] = valor;
    else el.setAttribute(nome, valor);
  }
  el.append(...filhos.filter(filho => filho !== null && filho !== undefined));
  return el;
}

function botao(texto, aoClicar, classe = '') {
  return criar('button', { type: 'button', classe, aoClicar }, texto);
}

function botaoIcone(nome, texto, aoClicar, classe = '') {
  return criar('button', { type: 'button', classe, aoClicar }, icone(nome), texto);
}

function iniciais(nome) {
  const partes = nome.replace(/^Dra?\.\s+/, '').split(/\s+/);
  const ultima = partes.length > 1 ? partes.at(-1)[0] : '';
  return (partes[0][0] + ultima).toUpperCase();
}

// Os canais respondem { ok, dados } ou { ok, erro }.
async function pedir(nome, ...argumentos) {
  const resposta = await window.medclin[nome](...argumentos);
  if (!resposta.ok) throw new Error(resposta.erro);
  return resposta.dados;
}

let esconderRecado;

function avisar(texto, erro = false) {
  const recado = document.getElementById('recado');
  recado.textContent = texto;
  recado.classList.toggle('recado-erro', erro);
  recado.hidden = false;
  clearTimeout(esconderRecado);
  esconderRecado = setTimeout(() => { recado.hidden = true; }, erro ? 7000 : 3000);
}

async function tentar(tarefa) {
  try {
    return await tarefa();
  } catch (erro) {
    avisar(erro.message, true);
    if (/sessão terminou/.test(erro.message)) iniciar();
    return undefined;
  }
}

function semAcento(texto) {
  return String(texto).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function contem(texto, termo) {
  return semAcento(texto).includes(semAcento(termo.trim()));
}

function porNome(a, b) {
  return a.nome.localeCompare(b.nome, 'pt-BR');
}

function dataHora(iso) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function tabela(colunas, linhas, vazio) {
  if (!linhas.length) return criar('p', { classe: 'vazio' }, vazio);
  const cabecalho = colunas.map(coluna => coluna
    ? criar('th', { scope: 'col' }, coluna)
    : criar('th', { scope: 'col', classe: 'nao-imprimir' }, criar('span', { classe: 'so-leitor' }, 'Ações')));
  return criar('div', { classe: 'rolagem' },
    criar('table', {},
      criar('thead', {}, criar('tr', {}, ...cabecalho)),
      criar('tbody', {}, ...linhas)));
}

function paragrafos(texto) {
  return texto.split('\n').filter(linha => linha.trim()).map(linha => criar('p', {}, linha));
}

function etiqueta(texto, tipo) {
  return criar('span', { classe: `etiqueta ${tipo}` }, texto);
}
