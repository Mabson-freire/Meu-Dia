# Roteiro

Decisões já tomadas: dados **só no aparelho** (sem login nem servidor de dados) · uso **pessoal** ·
gratuito **com anúncios** e, depois, versão **paga sem anúncios** · **sem orçamento** inicial para certificado ·
Android antes do iOS (sem Mac por enquanto) · nome definitivo a decidir **antes de publicar**.

## Fase 0 — Base do projeto ✅ (v2.0.0)
Código organizado em arquivos, versão visível, migração dos dados, testes automáticos, histórico Git.

## Fase 1 — Aplicativo de Windows (.exe)
- Empacotar `app/` com **Electron** (instalador `.exe` + versão portátil), janela própria, ícone, notificações nativas.
- **Primeiro, um teste de viabilidade da voz**: o reconhecimento de voz do Chrome pode não funcionar dentro do app
  empacotado. Plano B: ditado do Windows (Win+H) ou serviço de transcrição.
- Atualização automática pelos *releases* do GitHub (GitHub Actions gera o `.exe` a cada tag).
- Sem assinatura digital no início: o Windows mostra "editor desconhecido"; incluir guia de instalação.
  Opção futura barata: Microsoft Store (taxa única pequena, a loja assina o app) — conferir valores.
- Migração dos dados do navegador para o .exe: Exportar/Importar guiado.
- Backup automático em arquivo (os dados só existem no aparelho).

## Fase 2 — Versão online (PWA)
- Publicar `app/` como site estático (Cloudflare Pages ou GitHub Pages) com HTTPS e domínio.
- Controle de cache do service worker por versão, para o usuário sempre receber a versão nova.
- Página de apresentação, política de privacidade e termos (necessários também para as lojas e anúncios).
- Anúncios na web (AdSense) só depois da aprovação do site.

## Fase 3 — Android
- Empacotar com **Capacitor**. Conta Google Play (US$ 25, pagamento único).
- Maior adaptação: lembretes e atrasos viram **notificações locais agendadas** (o celular fecha apps em segundo plano).
- Voz nativa, layout revisado para toque.
- Anúncios (AdMob) com aviso de consentimento (LGPD); compra única "remover anúncios".
- Anúncio nunca durante notificações, cronômetro ou comemoração do dia zerado.

## Fase 4 — iOS
Quando houver acesso a um Mac (ou serviço de build na nuvem) e conta Apple Developer (US$ 99/ano).

## Pendências de produto
- Definir o **nome definitivo** e conferir disponibilidade (marca e lojas).
- Definir **licença** do código.
- Chave de "plano" (gratuito/pago) no app, para ligar e desligar anúncios sem reescrever.

## Débitos técnicos conhecidos (não urgentes)
- Excluir categorias padrão: elas voltam depois de recarregar (`normS` mescla `DEFAULT_CATS`).
- Excluir a categoria "Outros" pode deixar tarefas sem categoria válida.
- Datas abreviadas (SEG, JAN…) só no topo; alguns textos ainda usam o formato antigo.
- Depois de importar ou limpar os dados, as listas de categorias dos formulários não são recarregadas.
- Tema padrão é escuro e ignora a preferência do sistema.
