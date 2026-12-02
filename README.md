# Furo Humanizado — App de gestão

Aplicativo web para gestão do serviço de furo humanizado: agendamento de
pacientes, metas do negócio, DRE preenchível e portfólio interativo dos
serviços — pronto para hospedar no **Cloudflare Pages**, com banco de dados
**Cloudflare D1** e backend em **Cloudflare Pages Functions** (sem
frameworks pesados, sem build step: é só HTML/CSS/JS + funções serverless).

## O que já está implementado

- **Portfólio público** (`portfolio.html`) com os serviços, preços, tempo de
  cicatrização e avaliações de pacientes.
- **Agendamento público** (`agendar.html`) com termo de consentimento
  informado assinado digitalmente (nome completo + checkbox).
- **Área do cliente** (`cliente.html`): a paciente consulta seu histórico e
  cuidados pós-procedimento com telefone + código de acesso (gerado
  automaticamente, sem precisar de senha).
- **Painel administrativo** (login em `login.html`):
  - **Dashboard** com metas do mês, próximos agendamentos e avisos
    (estoque baixo, avaliações pendentes).
  - **Agendamentos**: lista, filtros por data/status, confirmar/concluir/
    cancelar, criar agendamento presencial.
  - **Pacientes**: cadastro, busca, histórico de atendimentos, alergias/
    observações, código de acesso da área do cliente.
  - **Metas**: definição mensal (faturamento, atendimentos, novas
    pacientes) e comparação com o realizado.
  - **DRE preenchível**: receita, custos variáveis, despesas fixas,
    cálculo automático de margem, histórico mês a mês e botão de
    impressão/"salvar como PDF" (usa o diálogo de impressão do navegador).
  - **Estoque**: controle de quantidade mínima com alerta visual.
  - **Portfólio (admin)**: cadastrar/editar serviços, preço, cuidados,
    ativar/desativar.
  - **Avaliações**: aprovar/ocultar/excluir avaliações enviadas pelo site.
  - **Usuários**: perfis de acesso — Administradora (acesso completo) e
    Auxiliar (sem acesso a DRE, Usuários e edição de Portfólio).
  - **Minha conta**: trocar a própria senha.

## Estrutura do projeto

```
wrangler.toml       → configuração do Cloudflare Pages + D1
schema.sql          → cria as tabelas no banco D1
seed.sql            → usuário administrador inicial + serviços de exemplo
public/              → tudo o que é servido como site (HTML/CSS/JS)
functions/api/        → backend (Cloudflare Pages Functions)
functions/_lib/        → funções compartilhadas (sessão, senha, respostas)
```

## Pré-requisitos

- Conta no [Cloudflare](https://dash.cloudflare.com) (plano gratuito já
  serve para começar).
- [Node.js](https://nodejs.org) instalado no seu computador (para rodar o
  `wrangler`, a ferramenta de linha de comando do Cloudflare).

## Passo a passo do deploy

1. **Extraia o .zip** em uma pasta no seu computador e abra um terminal
   nela.

2. **Instale as dependências** (só o `wrangler`):
   ```bash
   npm install
   ```

3. **Login no Cloudflare:**
   ```bash
   npx wrangler login
   ```
   (abre o navegador para autorizar).

4. **Crie o banco de dados D1:**
   ```bash
   npx wrangler d1 create furo_humanizado_db
   ```
   O comando devolve um `database_id`. Copie esse valor e cole no arquivo
   `wrangler.toml`, no lugar de `COLOQUE_AQUI_O_DATABASE_ID`.

5. **Crie as tabelas e os dados iniciais no banco remoto:**
   ```bash
   npx wrangler d1 execute furo_humanizado_db --remote --file=./schema.sql
   npx wrangler d1 execute furo_humanizado_db --remote --file=./seed.sql
   ```

6. **Publique o site:**
   ```bash
   npx wrangler pages deploy public
   ```
   Na primeira vez, o wrangler pergunta o nome do projeto Pages — pode
   usar `furo-humanizado-app`. Ele devolve uma URL tipo
   `https://furo-humanizado-app.pages.dev`.

7. **Ligue o banco D1 ao projeto Pages** (necessário na primeira vez,
   pelo painel do Cloudflare): acesse **Workers & Pages → seu projeto →
   Settings → Functions → D1 database bindings** e adicione uma ligação
   com **Variable name = `DB`** apontando para `furo_humanizado_db`.
   Depois disso, rode o deploy de novo (`npx wrangler pages deploy public`)
   para garantir que a ligação está ativa.

8. **Acesse o site publicado**, vá em **Equipe** (`/login.html`) e entre
   com:
   - e-mail: `admin@seunegocio.com`
   - senha: `trocar123`

   **Troque essa senha imediatamente** em *Minha conta*, e depois crie o
   seu próprio usuário administrador em *Usuários* caso queira usar outro
   e-mail (edite o seed ou crie um novo e desative o antigo).

9. **(Opcional) Domínio próprio**: em **Workers & Pages → seu projeto →
   Custom domains**, adicione o domínio do seu negócio.

Sempre que você editar o código, rode `npx wrangler pages deploy public`
de novo para publicar a atualização.

## Testar localmente antes de publicar (opcional)

```bash
npm run dev
```
Isso abre o site em `http://localhost:8788` com um banco D1 local (os
dados de teste não afetam o banco remoto). Rode os scripts de schema/seed
localmente (sem `--remote`) para popular esse banco de testes:
```bash
npm run db:schema
npm run db:seed
```

## Limitações conhecidas / próximos passos sugeridos

- **Notificações automáticas** (WhatsApp/e-mail/SMS de lembrete) não
  estão implementadas — isso depende de contratar um serviço externo
  (ex.: Resend para e-mail, Twilio/Z-API para WhatsApp) e integrar com a
  API key deles. O dashboard já mostra os lembretes do dia a dia dentro
  do painel.
- **Upload de imagens do portfólio**: por enquanto, o campo "imagem" de
  cada serviço aceita um link (URL) de imagem — ainda não há botão de
  upload direto. Para isso, o próximo passo é usar o Cloudflare R2 (já
  mencionado no briefing) e adicionar um campo de upload.
- **Programa de fidelidade/indicação**: não incluído nesta primeira
  versão — pode ser um cadastro simples de pontos por paciente.
- **Proteção contra spam no agendamento público**: para um negócio com
  bastante tráfego, vale adicionar o Cloudflare Turnstile (captcha
  gratuito do Cloudflare) no formulário de `agendar.html`.
- A senha é armazenada com PBKDF2 (nativo do Cloudflare Workers, sem
  bibliotecas externas) — seguro para uso real, mas sem "esqueci minha
  senha" por e-mail automático (hoje a administradora reativa/recria o
  acesso em Usuários).
