# Versionamento e fluxo de trabalho

## Número da versão (SemVer): `MAIOR.MENOR.CORREÇÃO`

| Muda | Quando | Exemplo |
|---|---|---|
| **CORREÇÃO** (`2.0.1`) | conserta um erro, sem funcionalidade nova | texto cortado, cálculo errado |
| **MENOR** (`2.1.0`) | funcionalidade nova que não quebra nada | novo tipo de repetição |
| **MAIOR** (`3.0.0`) | mudança grande ou incompatível | redesenho, mudança de formato sem migração |

A versão vive em **um lugar só**: `package.json`. O `npm run version:sync` copia para `app/js/00-version.js`
(o teste `smoke` falha se os dois divergirem).

## Fluxo de uma mudança

1. `git switch main && git pull`
2. `git switch -c melhoria/nome-curto` (ou `correcao/nome-curto`)
3. Faça a mudança. Se mexer em comportamento, **inclua ou ajuste um teste** em `tests/`.
4. `npm test` precisa passar.
5. Anote em `CHANGELOG.md`, seção **[Não lançado]**.
6. `git commit` com mensagem clara (ex.: `Adiciona repetição mensal às rotinas`).
7. Abra um Pull Request no GitHub (ou, trabalhando sozinho, faça merge na `main` depois dos testes).

## Fazer um release

```bash
git switch main && git pull
npm test
npm version minor --no-git-tag-version   # ou patch / major
npm run version:sync
# no CHANGELOG.md: renomeie [Não lançado] para [X.Y.Z] — AAAA-MM-DD e crie um [Não lançado] vazio
git add -A
git commit -m "Release vX.Y.Z"
git tag vX.Y.Z
git push && git push --tags
npm run pack:local                       # gera dist/Meu-Dia-Local-vX.Y.Z.zip
```

Cada release é uma **tag** (`v2.0.0`, `v2.1.0`...). Para voltar a qualquer versão antiga:
`git switch --detach v1.9.0`. Para ver o que mudou entre duas: `git diff v1.9.0 v2.0.0 --stat`.

## Formato dos dados salvos (muito importante)

Os dados dos usuários ficam no aparelho (`localStorage`, chave `meudia.v1`) e **nunca podem ser perdidos
numa atualização**. Por isso o formato tem número próprio: `DATA_SCHEMA` em `app/js/00-version.js`
(hoje **2**).

Regras:

1. **Só mexa no formato dos dados com uma migração.** Se uma mudança altera, renomeia ou exige um campo
   novo nos dados já salvos: suba `DATA_SCHEMA` (de 2 para 3) e adicione em `MIGRATIONS`
   (`app/js/02-state.js`) a função `2: x => { … }` que converte os dados antigos.
2. Campos novos **opcionais** (com valor padrão no código) não precisam de migração.
3. Nunca remova campos em uma migração sem ter certeza; prefira ignorar.
4. Escreva um teste em `tests/data.test.js` com um exemplo de dados do formato anterior.
5. O app guarda uma cópia dos dados originais antes de migrar (`meudia.v1.backup-schema<N>`).
6. Backups exportados de um schema **mais novo** que o do app são recusados (evita corromper dados).

Uma mudança de `DATA_SCHEMA` normalmente pede pelo menos uma versão **MENOR**.

## Mensagens de commit

Em português, no imperativo, uma linha objetiva. Exemplos: `Corrige texto sob o microfone`,
`Adiciona editar detalhamento`, `Atualiza testes do calendário`.
