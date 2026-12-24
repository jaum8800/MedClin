const fs = require('node:fs');
const path = require('node:path');
const { lerJson, gravarJson } = require('./arquivos');

// A configuração é de cada computador. Os dados ficam na pasta escolhida.
function criarConfiguracao(pastaDoUsuario) {
  const arquivo = path.join(pastaDoUsuario, 'config.json');
  const pastaLocal = path.join(pastaDoUsuario, 'dados');

  function pastaDados() {
    const escolhida = lerJson(arquivo, {}).pastaDados;
    if (escolhida) return escolhida;
    fs.mkdirSync(pastaLocal, { recursive: true });
    return pastaLocal;
  }

  function escolherPasta(pasta) {
    gravarJson(arquivo, { pastaDados: pasta });
  }

  function acessivel() {
    try {
      fs.accessSync(pastaDados(), fs.constants.R_OK | fs.constants.W_OK);
      return true;
    } catch {
      return false;
    }
  }

  return { pastaDados, escolherPasta, acessivel };
}

module.exports = { criarConfiguracao };
