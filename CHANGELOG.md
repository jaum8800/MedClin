# Mudanças por versão

## 1.2.0

- "Esqueci minha senha": o TI recebe o pedido, e quem é do TI pode usar um código de recuperação
- Botão para cada pessoa trocar a própria senha
- Aba de orientações ao paciente, com doenças, procedimentos e prazos de espera
- Avisos separados em aviso, notícia e urgente, com opção de fixar
- Visual novo no login, no painel e nas listas
- Filtro por especialidade em Médicos
- Exemplo com 5 hospitais, 42 médicos e 8 clínicas, que também pode ser carregado pela Área do TI

## 1.1.0

Código reescrito a partir da especificação da versão 1.0.1.

- Senhas guardadas com hash, em vez de texto puro no navegador
- Sem contas nem senhas padrão: a primeira conta é criada no primeiro acesso
- Bloqueio de 5 minutos depois de 5 senhas erradas
- Permissões conferidas no processo principal, e não só na tela
- Uma pessoa não sobrescreve mais a edição da outra
- Quando a pasta da rede cai, o sistema avisa em vez de gravar em uma pasta local
- Código dividido em arquivos menores, com testes

## 1.0.1

Versão que serviu de especificação: consulta de médicos e credenciadas, perfis, histórico e backup em JSON.
