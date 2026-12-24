const texto = (max, obrigatorio = false) => ({ tipo: 'texto', max, obrigatorio });
const opcao = (...valores) => ({ tipo: 'opcao', valores });

const CAMPOS = {
  hospitais: {
    nome: texto(80, true),
    status: opcao('operacional', 'lotado', 'manutencao')
  },
  medicos: {
    hospitalId: texto(40, true),
    credenciadaId: texto(40),
    nome: texto(80, true),
    especialidade: texto(60, true),
    cirurgiao: { tipo: 'booleano' },
    faixaEtaria: texto(40),
    encaixe: opcao('sim', 'nao', 'consultar'),
    exigencia: opcao('nenhuma', 'encaminhamento', 'exame', 'laudo'),
    observacao: texto(300)
  },
  credenciadas: {
    nome: texto(80, true),
    especialidades: { tipo: 'lista', max: 60 },
    endereco: texto(160),
    telefone: texto(30),
    regiao: texto(60),
    status: opcao('ativa', 'inativa')
  },
  avisos: {
    titulo: texto(80, true),
    mensagem: texto(500, true),
    categoria: opcao('aviso', 'noticia', 'urgente'),
    fixado: { tipo: 'booleano' }
  },
  orientacoes: {
    tipo: opcao('doenca', 'procedimento', 'prazo'),
    titulo: texto(100, true),
    prazo: texto(60),
    resumo: texto(400, true),
    informar: texto(1500),
    atencao: texto(800),
    fonte: texto(200),
    link: { tipo: 'link', max: 300 }
  }
};

const NOMES = {
  nome: 'Nome',
  hospitalId: 'Hospital',
  especialidade: 'Especialidade',
  titulo: 'Título',
  mensagem: 'Mensagem',
  resumo: 'Resumo'
};

function valorValido(campo, regra, valor) {
  if (regra.tipo === 'booleano') return valor === true;

  if (regra.tipo === 'opcao') {
    if (valor === undefined) return regra.valores[0];
    if (!regra.valores.includes(valor)) throw new Error(`Valor inválido em ${campo}.`);
    return valor;
  }

  if (regra.tipo === 'lista') {
    if (!Array.isArray(valor)) return [];
    const itens = valor.map(item => String(item).trim().slice(0, regra.max)).filter(Boolean);
    return [...new Set(itens)];
  }

  const limpo = String(valor ?? '').trim();
  if (regra.obrigatorio && !limpo) throw new Error(`Preencha o campo ${NOMES[campo] || campo}.`);
  if (limpo.length > regra.max) {
    throw new Error(`${NOMES[campo] || campo} aceita até ${regra.max} caracteres.`);
  }
  if (regra.tipo === 'link' && limpo && !limpo.startsWith('https://www.gov.br/')) {
    throw new Error('O link precisa começar com https://www.gov.br/');
  }
  return limpo;
}

// Devolve só os campos conhecidos. O que vier a mais da tela é ignorado.
function validar(colecao, registro) {
  if (!Object.hasOwn(CAMPOS, colecao)) throw new Error('Tipo de cadastro desconhecido.');
  const limpo = {};
  for (const [campo, regra] of Object.entries(CAMPOS[colecao])) {
    limpo[campo] = valorValido(campo, regra, registro[campo]);
  }
  return limpo;
}

module.exports = { validar, COLECOES: Object.keys(CAMPOS) };
