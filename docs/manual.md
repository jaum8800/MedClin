# Manual de uso

## Primeiro acesso

1. Abra o MedClin e crie a primeira conta. Ela terá perfil de TI.
   Anote o código de recuperação que aparece em seguida e guarde fora do computador.
2. Para testar, marque **Começar com dados fictícios**. Para uso real, deixe desmarcado.
3. Em **Área do TI**, cadastre os hospitais e as contas da equipe.

Para trabalhar em rede, em **Área do TI > Mudar pasta de dados** escolha uma pasta compartilhada **antes** de cadastrar. Mudar a pasta não copia os dados antigos: exporte um backup, mude a pasta, crie a conta de TI e importe o backup.

Nos outros computadores, clique em **A equipe já usa o MedClin? Escolha a pasta da rede** na tela inicial e aponte para a mesma pasta.

## O que cada perfil pode fazer

| Ação | Visualizador | Admin | TI |
| --- | :---: | :---: | :---: |
| Consultar, buscar, imprimir e exportar CSV | sim | sim | sim |
| Editar médicos, credenciadas, orientações e avisos | | sim | sim |
| Ver o histórico | | só ações de Admin | tudo |
| Gerenciar hospitais e contas | | | sim |
| Exportar e importar backup, limpar histórico | | | sim |

## Esqueci minha senha

**Qualquer pessoa:** na tela de login, clique em **Esqueci minha senha**, informe o usuário e clique em **Pedir senha nova ao TI**. O pedido aparece no painel do TI.

**TI, para atender um pedido:** em **Área do TI > Contas**, clique em **Editar**, crie uma senha nova e avise a pessoa. Peça que ela use **Trocar senha**, no menu, assim que entrar.

**TI que esqueceu a própria senha:** em **Esqueci minha senha**, use o código de recuperação. Ele vale uma vez, e um novo aparece em seguida. Se não tiver o código, outra conta de TI pode criar uma senha nova. Contas criadas antes da versão 1.2 podem gerar o código em **Área do TI**.

## Tarefas comuns

**Consultar uma orientação:** em **Orientações**, escolha doenças, procedimentos ou prazos de espera. Use **Imprimir** para entregar ao paciente.

**Avisar a equipe:** em **Avisos e notícias**, clique em **Publicar**. Um aviso **Urgente** aparece no topo de todas as telas até ser excluído ou mudar de tipo.

**Mudar o encaixe de um médico:** em **Médicos**, clique na célula, escolha o valor e aperte Enter. Esc cancela.

**Achar uma especialidade:** digite na busca do topo. Ela procura em todos os hospitais e clínicas.

**Ver só quem tem encaixe:** em **Médicos**, marque **Só com encaixe**.

**Abrir a planilha no Excel:** clique em **Exportar CSV** e abra o arquivo.

**Desbloquear alguém:** em **Área do TI > Contas**, clique em **Editar** e crie uma senha nova.

## Mensagens

| Mensagem | O que fazer |
| --- | --- |
| Outra pessoa alterou este registro | A tela já mostra os dados novos. Confira e edite de novo. |
| Outra pessoa está salvando agora | Espere alguns segundos e tente de novo. |
| Não foi possível abrir a pasta de dados | Verifique a rede e clique em **Tentar de novo**. |
| Muitas tentativas | Espere o tempo indicado ou peça ao TI uma nova senha. |
| O arquivo database.json está danificado | Siga [Restaurar um backup automático](dados.md#restaurar-um-backup-automático). |

## Orientações de saúde

O conteúdo ajuda a equipe a informar, e não a diagnosticar. Antes do uso real, um profissional de saúde da unidade deve revisar cada página, e alguém precisa conferir as fontes com frequência: prazos e recomendações mudam.
