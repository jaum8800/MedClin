const janela = document.getElementById('janela');
const formJanela = document.getElementById('form-janela');
let aoConfirmar = null;

function montarCampo(campo, valor) {
  const { nome, rotulo, tipo = 'texto', opcoes, max } = campo;
  const id = `campo-${nome}`;

  if (tipo === 'booleano') {
    return criar('label', { classe: 'caixa' },
      criar('input', { type: 'checkbox', name: nome, id, checked: Boolean(valor) }), rotulo);
  }

  let entrada;
  if (tipo === 'opcao') {
    entrada = criar('select', { name: nome, id },
      ...Object.entries(opcoes).map(([chave, texto]) => criar('option', { value: chave }, texto)));
    entrada.value = valor ?? Object.keys(opcoes)[0];
  } else if (tipo === 'longo') {
    entrada = criar('textarea', { name: nome, id, rows: 3, value: valor ?? '' });
  } else {
    entrada = criar('input', { type: tipo === 'senha' ? 'password' : 'text', name: nome, id, value: valor ?? '' });
  }
  if (max) entrada.maxLength = max;
  return criar('label', {}, rotulo, entrada);
}

function abrirJanela({ titulo, campos = [], valores = {}, texto, confirmar = 'Salvar', perigo = false, soConfirmar = false, salvar }) {
  document.getElementById('titulo-janela').textContent = titulo;
  document.getElementById('erro-janela').textContent = '';
  document.getElementById('campos-janela').replaceChildren(
    ...(texto ? [criar('p', {}, texto)] : []),
    ...campos.map(campo => montarCampo(campo, valores[campo.nome])));

  janela.classList.toggle('larga', campos.length > 6);

  const botaoConfirmar = document.getElementById('confirmar-janela');
  botaoConfirmar.textContent = confirmar;
  botaoConfirmar.classList.toggle('perigo', perigo);
  document.getElementById('cancelar-janela').hidden = soConfirmar;
  janela.dataset.soConfirmar = soConfirmar;

  aoConfirmar = () => {
    const dados = { ...valores };
    for (const { nome, tipo } of campos) {
      const entrada = formJanela.elements[nome];
      dados[nome] = tipo === 'booleano' ? entrada.checked : entrada.value;
    }
    return salvar(dados);
  };
  janela.showModal();
}

function mostrarCodigo(codigo, aoFechar) {
  abrirJanela({
    titulo: 'Guarde seu código de recuperação',
    texto: 'Ele permite entrar se você esquecer a senha. Anote fora do computador: ele não aparece de novo e vale uma única vez.',
    confirmar: 'Já guardei',
    soConfirmar: true,
    salvar: async () => aoFechar?.()
  });
  document.getElementById('campos-janela').append(criar('output', { classe: 'codigo' }, codigo));
}

function confirmarExclusao(nome, excluir) {
  abrirJanela({
    titulo: 'Excluir registro',
    texto: `Excluir ${nome}? Um backup é feito antes da exclusão.`,
    confirmar: 'Excluir',
    perigo: true,
    salvar: excluir
  });
}

formJanela.addEventListener('submit', async evento => {
  evento.preventDefault();
  const botaoConfirmar = document.getElementById('confirmar-janela');
  botaoConfirmar.disabled = true;
  try {
    await aoConfirmar();
    janela.close();
  } catch (erro) {
    document.getElementById('erro-janela').textContent = erro.message;
  } finally {
    botaoConfirmar.disabled = false;
  }
});

// O código aparece uma vez só, então Esc não pode fechar a janela sem querer
janela.addEventListener('cancel', evento => {
  if (janela.dataset.soConfirmar === 'true') evento.preventDefault();
});

document.getElementById('cancelar-janela').addEventListener('click', () => janela.close());
