# MedClin

Sistema de mesa para a equipe de um hospital descobrir, em segundos, qual médico atende cada especialidade, se há encaixe e o que informar ao paciente.

![Painel com hospitais e mural da equipe](docs/imagens/painel.png)

> Hospitais, médicos, clínicas e notícias das imagens e do exemplo são fictícios. As orientações sobre doenças e os prazos de espera vêm do Ministério da Saúde e da ANS, com a fonte em cada página.

**Projeto em desenvolvimento.** É um projeto de estudo e não está em uso em nenhum hospital. O instalador do Windows ainda não foi testado.

## Por que criei

Trabalhei como auxiliar administrativo em um hospital onde as consultas do dia a dia eram feitas em papel. Achar uma informação simples, como quem atende uma especialidade ou se há encaixe, tomava muito tempo, e se gastava muita folha.

O MedClin junta médicos, encaixes, clínicas credenciadas e avisos em um só lugar, usado por várias pessoas ao mesmo tempo pela rede.

## O que ele faz

- Médicos por hospital, com edição direta na tabela, e uma lista só de cirurgiões
- Encaixe, faixa etária, encaminhamento, exame e laudo por médico
- Rede credenciada com endereço, telefone e rota no Google Maps
- Orientações ao paciente: doenças, procedimentos e prazos de espera, prontas para imprimir
- Busca por médico, especialidade, clínica, cidade ou orientação, com ou sem acento
- Painel com totais e alerta de hospital fora de operação
- Mural com avisos, notícias e alertas urgentes, que aparecem em todas as telas
- Histórico de quem alterou o quê
- Três perfis de acesso: TI, Admin e Visualizador
- Recuperação de senha pelo TI ou por código
- Backup automático, planilha CSV, impressão econômica e tema escuro

## Como executar

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
npm start
```

No Windows, dois cliques em `abrir.bat` fazem a mesma coisa.

No primeiro acesso, crie a conta de TI e marque **Começar com dados fictícios** para testar. Não existe senha padrão.

| Comando | O que faz |
| --- | --- |
| `npm start` | abre o sistema |
| `npm test` | roda os testes de dados e de contas |
| `npm run build` | gera o instalador e a versão portátil em `dist/` (rode no Windows) |

![Orientação sobre dengue](docs/imagens/orientacao.png)

## Como foi feito

Electron, com HTML, CSS e JavaScript, sem framework, e ícones do [Lucide](https://lucide.dev). Não há servidor: os dados ficam em arquivos JSON numa pasta que pode estar na rede.

```
src/
  main/        acesso a disco, contas e permissões
  preload/     ponte entre a tela e o processo principal
  renderer/    telas e estilos
exemplo/       banco fictício
tests/         testes automatizados
docs/          documentação
```

## Documentação

- [Manual de uso](docs/manual.md)
- [Arquitetura](docs/arquitetura.md)
- [Dados e backup](docs/dados.md)
- [Segurança](docs/seguranca.md)
- [Mudanças por versão](CHANGELOG.md)

## Próximos passos

- Trocar os arquivos JSON por um banco SQL com servidor próprio
- Exigir troca de senha no primeiro acesso de cada conta
- Assinar o instalador do Windows

## Autor

João Vitor Sousa, [@jaum8800](https://github.com/jaum8800). Todos os direitos reservados.
