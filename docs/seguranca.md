# Segurança

## O que já é feito

- **Senhas:** hash com `scrypt` e sal aleatório por conta. O sistema não consegue mostrar uma senha, só trocar.
- **Tentativas:** 5 senhas erradas bloqueiam a conta por 5 minutos.
- **Recuperação:** o código tem 20 caracteres aleatórios, é guardado com hash, vale uma vez e segue o mesmo limite de tentativas. O pedido ao TI não revela se um usuário existe.
- **Permissões:** conferidas no processo principal a cada pedido. Esconder um botão não é a proteção.
- **Tela isolada:** `contextIsolation` e `sandbox` ligados, `nodeIntegration` desligado e uma política que só aceita scripts do próprio aplicativo.
- **Textos digitados:** nunca são interpretados como HTML.
- **Planilhas:** textos que começam com `=`, `+`, `-` ou `@` recebem um apóstrofo para o Excel não executar como fórmula.
- **Links:** só abre `www.google.com` e `www.gov.br`.

## O que o sistema não protege

Quem tem acesso à **pasta de dados** pode abrir, alterar ou apagar os arquivos sem passar pelo MedClin. Os JSON não são criptografados, e apagar `usuarios.json` faz o sistema voltar ao primeiro acesso.

Por isso:

- dê acesso à pasta só a quem usa o sistema;
- não cadastre dados de pacientes;
- guarde backups fora dessa pasta.

Resolver isso de verdade exige um servidor, que está nos próximos passos.

## Antes de publicar o código

O `.gitignore` já ignora `database.json`, `usuarios.json`, `logs.json` e `backup/`. O único banco no repositório é o de `exemplo/`, com dados inventados.
