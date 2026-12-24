const fs = require('node:fs');
const path = require('node:path');

const ESPERA_MAXIMA = 5000;
const TRAVA_VELHA = 15000;

const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));

function lerJson(arquivo, padrao) {
  let texto;
  try {
    texto = fs.readFileSync(arquivo, 'utf8');
  } catch (erro) {
    if (erro.code === 'ENOENT') return padrao;
    throw erro;
  }
  try {
    return JSON.parse(texto);
  } catch {
    // Não devolver o padrão aqui: o próximo salvamento apagaria tudo.
    throw new Error(`O arquivo ${path.basename(arquivo)} está danificado. Restaure um backup.`);
  }
}

// Grava em um temporário e renomeia. Se a energia cair no meio, o original continua inteiro.
function gravarJson(arquivo, conteudo) {
  const temporario = `${arquivo}.${process.pid}.tmp`;
  fs.writeFileSync(temporario, JSON.stringify(conteudo, null, 2));
  fs.renameSync(temporario, arquivo);
}

// Só um computador por vez altera a pasta. O "wx" falha se a trava já existir.
async function comTrava(pasta, tarefa) {
  const trava = path.join(pasta, '.trava');
  const limite = Date.now() + ESPERA_MAXIMA;

  while (true) {
    try {
      fs.writeFileSync(trava, String(process.pid), { flag: 'wx' });
      break;
    } catch (erro) {
      // No Windows, uma trava que está sendo apagada responde EPERM
      if (erro.code !== 'EEXIST' && erro.code !== 'EPERM') throw erro;
      if (travaAbandonada(trava)) {
        fs.rmSync(trava, { force: true });
        continue;
      }
      if (Date.now() > limite) {
        throw new Error('Outra pessoa está salvando agora. Tente de novo em alguns segundos.');
      }
      await esperar(50);
    }
  }

  try {
    return tarefa();
  } finally {
    fs.rmSync(trava, { force: true });
  }
}

function travaAbandonada(trava) {
  try {
    return Date.now() - fs.statSync(trava).mtimeMs > TRAVA_VELHA;
  } catch {
    return false;
  }
}

module.exports = { lerJson, gravarJson, comTrava };
