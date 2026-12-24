const { contextBridge, ipcRenderer } = require('electron');

const canal = nome => (...argumentos) => ipcRenderer.invoke(nome, ...argumentos);

contextBridge.exposeInMainWorld('medclin', {
  status: canal('server:status'),
  estado: canal('sessao:estado'),
  primeiroAcesso: canal('sessao:primeiroAcesso'),
  entrar: canal('sessao:entrar'),
  sair: canal('sessao:sair'),
  pedirSenha: canal('sessao:pedirSenha'),
  recuperar: canal('sessao:recuperar'),
  trocarSenha: canal('sessao:trocarSenha'),

  carregar: canal('db:load'),
  salvar: canal('db:save'),
  excluir: canal('db:delete'),
  logs: canal('db:logs'),
  limparLogs: canal('db:clearLogs'),
  exportarBackup: canal('db:exportBackup'),
  importarBackup: canal('db:importBackup'),
  exportarCsv: canal('db:exportCsv'),
  carregarExemplo: canal('db:loadExample'),

  usuarios: canal('users:list'),
  salvarUsuario: canal('users:save'),
  excluirUsuario: canal('users:delete'),
  novoCodigo: canal('users:newCode'),

  sistema: canal('app:sysinfo'),
  reiniciar: canal('app:restart'),
  escolherPasta: canal('app:chooseFolder'),
  abrirLink: canal('shell:open')
});
