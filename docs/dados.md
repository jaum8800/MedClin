# Dados e backup

## Onde ficam

Sem configuração, em `%APPDATA%\MedClin\dados`. O TI pode escolher outra pasta, inclusive de rede.

| Arquivo | Conteúdo |
| --- | --- |
| `database.json` | hospitais, médicos, credenciadas, orientações e avisos |
| `usuarios.json` | contas, com hash da senha e do código de recuperação |
| `logs.json` | últimas 500 ações |
| `backup/` | últimas 30 cópias do banco |

## Estrutura do database.json

Todo registro tem `id` e `versao`. A versão aumenta a cada edição.

| Lista | Campos |
| --- | --- |
| `hospitais` | `nome`, `status` (`operacional`, `lotado`, `manutencao`) |
| `medicos` | `hospitalId`, `credenciadaId` (vazio = próprio da unidade), `nome`, `especialidade`, `cirurgiao`, `faixaEtaria`, `encaixe` (`sim`, `nao`, `consultar`), `exigencia` (`nenhuma`, `encaminhamento`, `exame`, `laudo`), `observacao` |
| `credenciadas` | `nome`, `especialidades` (lista), `endereco`, `telefone`, `regiao`, `status` (`ativa`, `inativa`) |
| `avisos` | `titulo`, `mensagem`, `categoria` (`aviso`, `noticia`, `urgente`), `fixado`, `autor`, `data` |
| `orientacoes` | `tipo` (`doenca`, `procedimento`, `prazo`), `titulo`, `prazo`, `resumo`, `informar`, `atencao`, `fonte`, `link`, `atualizadoEm` |

Um hospital com médicos ou uma credenciada com vínculos não pode ser excluído.

## Backup

Antes de cada alteração, o banco é copiado para `backup/Usuario_Data_Horario.json`. Como só as 30 últimas cópias ficam, um dia de muito uso pode substituir todas. Exporte um backup em **Área do TI** com frequência e guarde em outro lugar.

O backup não inclui contas nem histórico.

### Restaurar um backup automático

**Se o sistema abre:** em **Área do TI > Importar backup**, escolha um arquivo da pasta `backup/`.

**Se o `database.json` está danificado:**

1. Feche o MedClin em todos os computadores.
2. Renomeie `database.json` para `database-danificado.json`.
3. Copie o arquivo mais recente de `backup/` para a pasta de dados com o nome `database.json`.
4. Abra o MedClin e confira os cadastros.

## Limites

- Feito para uma equipe pequena. Cada alteração regrava o arquivo inteiro.
- As telas dos colegas se atualizam a cada 15 segundos.
- Pastas sincronizadas, como OneDrive e Google Drive, não servem: elas não garantem a trava entre computadores. Use uma pasta de rede de verdade.

## Migração para SQL

Tabelas propostas: `usuarios`, `hospitais`, `medicos`, `especialidades`, `credenciadas`, `credenciada_especialidades`, `orientacoes`, `avisos` e `auditoria`. O banco ficaria atrás de um servidor, e só `banco.js` e `usuarios.js` mudariam no aplicativo.
