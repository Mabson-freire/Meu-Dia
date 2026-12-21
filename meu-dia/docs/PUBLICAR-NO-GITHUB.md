# Como publicar este projeto no seu GitHub (repositório privado)

O projeto já vem com o histórico Git completo (v1.5.0 → v2.0.0). Falta só enviá-lo para a sua conta.

## 1. Preparar (uma vez)

Instale o [Git](https://git-scm.com/downloads) e o [Node.js 22+](https://nodejs.org).
No terminal (ou Git Bash no Windows), dentro da pasta `meu-dia`:

```bash
git config user.name  "Seu Nome"
git config user.email "seu-email-do-github@exemplo.com"
git log --oneline          # confira o histórico
git tag                    # v1.5.0 … v2.0.0
```

> Os commits do histórico (v1.5 → v2.0.0) estão com o autor "Meu Dia (historico)". Os próximos
> commits que você fizer usarão o seu nome e e-mail configurados acima.

## 2. Criar o repositório no GitHub

1. Entre em <https://github.com/new>.
2. Nome sugerido: `meu-dia`. Marque **Private**.
3. **Não** marque "Add a README", `.gitignore` nem licença (o projeto já tem seus arquivos).
4. Clique em **Create repository** e copie o endereço (algo como `https://github.com/SEU-USUARIO/meu-dia.git`).

## 3. Enviar

```bash
git remote add origin https://github.com/SEU-USUARIO/meu-dia.git
git push -u origin main
git push --tags
```

O GitHub vai pedir login (use um *Personal Access Token* como senha, ou entre pelo
[GitHub Desktop](https://desktop.github.com), que faz tudo isso com botões: *File → Add local repository* e *Publish repository*).

## 4. Conferir

- Na página do repositório: a aba **Code** com as pastas `app`, `docs`, `tests`…
- Em **Releases/Tags**: `v1.5.0` até `v2.0.0`.
- Em **Actions**: o fluxo `Testes` roda sozinho a cada envio (`.github/workflows/test.yml`).
  Ele foi escrito mas ainda não foi executado no GitHub; se falhar, copie a mensagem de erro e me envie.

## 5. Depois

Siga `docs/VERSIONAMENTO.md` para cada mudança e release. Se você me enviar de volta a pasta do projeto
(ou o link do repositório), eu continuo a partir do estado mais recente.
