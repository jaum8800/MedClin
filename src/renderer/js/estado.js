const PERFIS = { ti: 'TI', admin: 'Admin', visualizador: 'Visualizador' };
const STATUS_HOSPITAL = { operacional: 'Operacional', lotado: 'Lotado', manutencao: 'Em manutenção' };
const STATUS_CLINICA = { ativa: 'Ativa', inativa: 'Inativa' };
const ENCAIXE = { sim: 'Sim', nao: 'Não', consultar: 'Consultar' };
const EXIGENCIA = { nenhuma: 'Nenhuma', encaminhamento: 'Encaminhamento', exame: 'Exame', laudo: 'Laudo' };

const CATEGORIA = { urgente: 'Urgente', noticia: 'Notícia', aviso: 'Aviso' };
const TIPO_ORIENTACAO = { doenca: 'Doenças', procedimento: 'Procedimentos', prazo: 'Prazos de espera' };

let usuario = null;
let db = { hospitais: [], medicos: [], credenciadas: [], avisos: [], orientacoes: [] };

const ehTi = () => usuario?.perfil === 'ti';
const podeEditar = () => ehTi() || usuario?.perfil === 'admin';

async function recarregar() {
  const novo = await pedir('carregar');
  const mudou = JSON.stringify(novo) !== JSON.stringify(db);
  db = novo;
  return mudou;
}

async function salvarRegistro(colecao, registro) {
  try {
    await pedir('salvar', colecao, registro);
  } finally {
    // Também recarrega quando dá conflito, para mostrar a versão que está valendo
    await recarregar();
    mostrarTela();
  }
}

async function excluirRegistro(colecao, id) {
  try {
    await pedir('excluir', colecao, id);
  } finally {
    await recarregar();
    mostrarTela();
  }
}

function nomeDoHospital(id) {
  return db.hospitais.find(h => h.id === id)?.nome || '';
}

function nomeDaClinica(id) {
  return db.credenciadas.find(c => c.id === id)?.nome || '';
}
