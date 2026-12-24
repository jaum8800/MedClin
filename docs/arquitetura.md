# Arquitetura

## Visão geral

```
Tela (renderer)  →  Ponte (preload)  →  Processo principal  →  Arquivos JSON
sem acesso           só funções          login, permissão,      pasta local
a disco              listadas            validação e gravação   ou de rede
```

A tela nunca acessa o disco. Ela pede algo por um canal, e o processo principal decide se aquela conta pode fazer aquilo.

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `src/main/main.js` | abre a splash e a janela |
| `src/main/canais.js` | canais, sessão, permissões e exportações |
| `src/main/banco.js` | cadastros, histórico e backup |
| `src/main/usuarios.js` | contas, senhas e bloqueio |
| `src/main/validar.js` | campos aceitos em cada cadastro |
| `src/main/arquivos.js` | leitura, gravação segura e trava |
| `src/main/configuracao.js` | pasta de dados deste computador |
| `src/preload/preload.js` | funções que a tela pode chamar |
| `src/renderer/js/app.js` | menu, troca de telas, tema e atualização automática |
| `src/renderer/js/estado.js` | dados carregados e conta atual |
| `src/renderer/js/util.js`, `janela.js` | funções comuns e formulários |
| demais arquivos em `src/renderer/js` | um por tela |

## Canais

Toda resposta é `{ ok: true, dados }` ou `{ ok: false, erro }`.

| Canal | Quem pode | Função |
| --- | --- | --- |
| `server:status` | todos, sem login | diz se a pasta de dados está acessível |
| `sessao:estado`, `sessao:entrar`, `sessao:sair` | todos, sem login | sessão |
| `sessao:primeiroAcesso` | só quando não há contas | cria a primeira conta de TI |
| `sessao:pedirSenha`, `sessao:recuperar` | todos, sem login | pedido de senha nova e código de recuperação |
| `sessao:trocarSenha` | todos os perfis | troca a própria senha |
| `app:chooseFolder` | sem login ou TI | escolhe a pasta de dados |
| `shell:open` | todos | abre rota no Google Maps ou página do gov.br e recusa outros endereços |
| `db:load`, `db:exportCsv` | todos os perfis | lê os cadastros e salva planilha |
| `db:save`, `db:delete` | Admin e TI | altera um registro (hospital, só TI) |
| `db:logs` | Admin e TI | histórico, filtrado para o Admin |
| `db:clearLogs`, `db:exportBackup`, `db:importBackup`, `db:loadExample` | TI | manutenção |
| `users:list`, `users:save`, `users:delete`, `users:newCode` | TI | contas |
| `app:sysinfo`, `app:restart` | TI | sistema |

## Como uma edição é salva

1. A tela envia só o registro alterado, com o número de versão que ela conhecia.
2. O processo principal confere a conta, o perfil e os campos.
3. Ele cria o arquivo `.trava` na pasta. Se já existir, espera até 5 segundos.
4. Relê o banco do disco. Se a versão do registro mudou, recusa a edição.
5. Copia o banco atual para `backup/`.
6. Grava em um arquivo temporário e renomeia.
7. Registra a ação no histórico e apaga a trava.

O passo 4 evita que duas pessoas se sobrescrevam. O passo 6 evita um arquivo pela metade se faltar energia. Uma trava com mais de 15 segundos é considerada abandonada.

## Decisões

- **JSON em vez de SQL:** funciona em uma pasta de rede, sem instalar servidor. Atende uma equipe pequena, e o limite está em [Dados e backup](dados.md#limites).
- **Sem framework:** são poucas telas, e a tabela é recriada a cada mudança.
- **Sem gravar localmente quando a rede cai:** uma cópia local ficaria diferente da oficial sem ninguém perceber.
