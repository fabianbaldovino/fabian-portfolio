# Área do cliente: dossiê técnico para auditoria

Estado em 30/12/2026. Todo o trabalho está no PR #18 (rascunho, sem merge):
https://github.com/fabianbaldovino/fabian-portfolio/pull/18, branch `claude/project-thread-2rrccq`.
Nada disto está no site em produção (www.fabian.art.br). A prévia da Vercel usa o Firebase real:
https://fabian-portfolio-q94p-git-claude-projec-d5621c-fabian-baldovino.vercel.app/cliente

## 1. O que é

Uma área com login em `/cliente`, onde o cliente da produtora:

- assiste às versões do vídeo (V1, V2…);
- comenta num timecode (o comentário fica preso ao segundo do vídeo e vira um marcador na linha do tempo);
- envia os comentários como pedido de refação, ou aprova a versão (com nome, data e hora registrados);
- vê no topo quantas refações do contrato já usou ("1 de 2").

O Fabian tem um painel (`/cliente/painel`) para cadastrar clientes, criar projetos, publicar versões, marcar os comentários como ajustados, mudar o número de refações do contrato e informar o link do Drive com o arquivo final.

Requisito do dono: custo zero. Tudo roda em planos gratuitos.

## 2. Arquitetura

| Parte | Escolha | Por quê |
|---|---|---|
| Site | Next.js 16.3.5 (App Router), React 19.1, Tailwind 4, hospedado na Vercel | já era o stack do site |
| Vídeo | YouTube "não listado", tocado pela IFrame Player API (`youtube-nocookie.com`) | grátis; a API expõe `getCurrentTime`/`seekTo`, o que o player do Google Drive não faz |
| Arquivo final | link do Google Drive informado pelo Fabian | entrega em alta, fora do player |
| Login | Firebase Authentication, e-mail e senha | plano Spark gratuito |
| Dados | Cloud Firestore, região `southamerica-east1` | plano Spark gratuito, regras de segurança no servidor |
| Avisos por e-mail | rota do Next.js + SMTP da caixa contato@fabian.art.br (Hostinger) | caixa já paga; sem chave de serviço do Firebase |

Projeto Firebase: `fabian-area-do-cliente` (nº 136306368173), dono fbpaciel@gmail.com, sem faturamento ligado.
Web app: `1:136306368173:web:f701a0a9baf942cd1f7024`.

O site é renderizado no cliente nas rotas `/cliente/*`. Não há backend próprio além da rota de avisos. Quem protege os dados são as regras do Firestore. A configuração web do Firebase (apiKey etc.) é pública por natureza e está no código.

## 3. Caminhos no repositório

Telas e rotas:

- `src/app/cliente/layout.tsx`: metadata `noindex, nofollow`.
- `src/app/cliente/page.tsx`: login (`LoginForm`).
- `src/app/cliente/projetos/page.tsx`: lista de projetos do cliente (`ClientProjects`).
- `src/app/cliente/projetos/[id]/page.tsx`: sala de revisão (`ReviewRoom`).
- `src/app/cliente/painel/page.tsx`: painel do Fabian (`AdminPanel`).
- `src/app/cliente/acao/page.tsx`: abre os links dos e-mails do Firebase, para criar a senha e confirmar o e-mail (`EmailAction`). Veja o item 7.
- `src/app/api/cliente/aviso/route.ts`: envio dos avisos por e-mail.

Componentes, em `src/components/portal/`:

- `PortalShell.tsx`: moldura visual, botão Sair, medidor de refações.
- `YouTubePlayer.tsx`: wrapper da IFrame API. Os métodos só ficam disponíveis depois do `onReady`.
- `ReviewRoom.tsx`: player, linha do tempo com marcadores, comentários, aprovação e diálogo de confirmação.
- `ClientProjects.tsx`, `AdminPanel.tsx`, `LoginForm.tsx`, `EmailAction.tsx`.

Dados e autenticação, em `src/lib/portal/`:

- `firebase.ts`: inicialização, `ADMIN_EMAIL`, uma segunda instância `convite` para cadastrar clientes sem trocar a sessão do Fabian, e o modo emulador.
- `auth.ts`: hook `useAuth`. É admin quem tem e-mail = contato@fabian.art.br **e** `emailVerified`.
- `db.ts`: leitura em tempo real (onSnapshot) e todas as escritas.
- `types.ts`: modelo das telas, contagem de refações e status.

Firebase e infraestrutura:

- `firestore.rules`: regras de segurança (já publicadas no projeto).
- `firebase.json`, `.firebaserc`, `firestore.indexes.json`: config do Firebase CLI. Os índices usam só o padrão.
- `next.config.ts`: CSP própria para `/cliente/:path*`. Libera o script do YouTube, os hosts do Firebase e o frame do `firebaseapp.com`. A CSP do resto do site não mudou.
- `public/robots.txt`: `Disallow: /cliente`.
- `src/app/globals.css` e `src/components/FloatingWhatsApp.tsx`: escondem a barra do WhatsApp no celular dentro da área do cliente.
- `scripts/test-firestore-rules.mjs`: 23 testes das regras contra os emuladores.

Dependências novas: `firebase@^13.5.1` e `nodemailer@^11.4.1`. Dependência de desenvolvimento: `@types/nodemailer`. Os dois lockfiles (`pnpm-lock.yaml` e `package-lock.json`) foram atualizados.

## 4. Modelo de dados (Firestore)

```
clients/{uid}                      company, contact, email, createdAt
projects/{id}                      clientId (= uid do cliente), title, format, contractRounds,
                                   versions: [{ n, youtubeId, uploadedAt, note? }], finalDriveUrl?, createdAt
projects/{id}/comments/{c}         versionN, t (segundos), text, authorUid, authorName, at, done?
projects/{id}/decisions/{versão}   versionN, type ("aprovado" | "refacao"), by, byUid, at, extra (bool)
```

- As refações usadas são o número de decisões com `type == "refacao"`.
- `extra = true` marca uma rodada acima do contrato.
- O ID da decisão é o número da versão, o que garante no máximo uma decisão por versão.

## 5. Regras de segurança (`firestore.rules`)

- **Admin:** `request.auth.token.email == 'contato@fabian.art.br' && email_verified == true`. Lê e escreve tudo, exceto decisões.
- **`clients/{uid}`:** só o admin ou o próprio cliente leem. Só o admin escreve.
- **`projects/{id}`:** o cliente lê só se `clientId == auth.uid`. As consultas do cliente filtram por `clientId`. Só o admin escreve, então o cliente não altera as refações do contrato nem as versões.
- **`comments`:**
  - O dono do projeto cria comentários apenas na última versão, sem decisão ainda, com `authorUid` próprio e `at == request.time`. O texto tem de 1 a 2000 caracteres e o conjunto de campos é fechado.
  - O dono apaga o próprio comentário enquanto a versão não tem decisão.
  - Só o admin atualiza (o campo `done`).
- **`decisions`:** o dono cria uma única vez, só para a última versão, com `byUid` próprio e `at == request.time`. Ninguém, nem o admin, altera ou apaga. Fica como registro.

Testes (`scripts/test-firestore-rules.mjs`): 23 casos, todos com o resultado esperado em 30/12/2026. Entre eles: admin sem e-mail confirmado não escreve; um cliente não lê o projeto de outro; um usuário qualquer cadastrado não lê os clientes; o cliente não muda as refações, não comenta em versão inexistente nem como outra pessoa, não decide a versão errada, não troca a decisão, não comenta depois de enviar e não marca comentário como feito; o admin não apaga decisão.

## 6. Fluxos

- **Primeiro acesso do Fabian:**
  - Em `/cliente`, ele usa "Primeiro acesso" com contato@.
  - O site cria a conta pela instância secundária, com uma senha aleatória que ninguém conhece.
  - Em seguida manda a confirmação do e-mail e o link para criar a senha.
  - O painel só abre com o e-mail confirmado. Se alguém criar a conta contato@ antes, não ganha acesso, porque não confirma o e-mail. O link para criar a senha, que chega na caixa do Fabian, tira o controle da conta de quem a criou.
- **Cadastro de cliente:**
  - O admin cria a conta pela instância secundária (com senha aleatória) e grava `clients/{uid}`.
  - O Firebase manda ao cliente o e-mail para ele criar a senha.
  - Se o e-mail já tiver conta, o cadastro falha e o painel mostra uma mensagem.
- **Revisão:**
  - O cliente comenta. O tempo do comentário vem do player, e o vídeo pausa quando ele começa a escrever.
  - Ele envia o pedido de refação ou aprova. Os dois passam por um diálogo de confirmação, e a aprovação exige marcar uma caixa.
  - A decisão é gravada e dispara o aviso por e-mail.
- **Nova versão:** o admin cola o link do YouTube. Se a versão atual já tem decisão, entra a V(n+1). Se não tem, a versão em revisão é substituída e os comentários dela continuam valendo. Depois o cliente recebe um aviso.

## 7. Avisos por e-mail (`src/app/api/cliente/aviso/route.ts`)

- O navegador chama `POST /api/cliente/aviso` com o ID token do Firebase.
- A rota confirma quem chama com `accounts:lookup` do Identity Toolkit. Depois lê os dados pela API REST do Firestore **com o token de quem chamou**, então as regras valem também aqui. Não há chave de serviço.
- **Decisão:** a rota exige que a decisão exista e tenha `byUid` igual a quem chamou. O e-mail vai para `NOTIFY_TO` (padrão: contato@fabian.art.br), com a lista de comentários e os timecodes.
- **Versão nova:** só o admin com e-mail confirmado pode chamar. O e-mail vai para o endereço do cliente.
- O texto vindo do usuário é escapado no HTML.
- Variáveis na Vercel:
  - `SMTP_PASS` é obrigatória. Sem ela a rota responde `sent:false` e nada é enviado. Em 30/12 ainda **não estava cadastrada**.
  - `SMTP_HOST` (padrão `smtp.hostinger.com`), `SMTP_PORT` (465), `SMTP_USER` (contato@) e `NOTIFY_TO` são opcionais.

## 8. Link de criar senha e confirmar e-mail

Os e-mails padrão do Firebase chegaram com `apiKey=` vazio, e a página hospedada `fabian-area-do-cliente.firebaseapp.com/__/auth/action` mostrou "The selected page mode is invalid". A causa provável é o projeto ter sido criado pela API, sem passar pelo console; isso não foi confirmado.

Para contornar, criei `/cliente/acao`, um handler próprio com `verifyPasswordResetCode`, `confirmPasswordReset` e `applyActionCode`. Ele abre direto quando `mode` e `oobCode` vêm na URL, ou aceita o link colado.

Pendente: no console do Firebase, em Authentication > Templates > "Personalizar URL de ação", apontar para `https://www.fabian.art.br/cliente/acao` quando o PR for publicado.

## 9. Como testar localmente

```
pnpm install
npx firebase-tools@14 emulators:start --only auth,firestore --project fabian-area-do-cliente
NEXT_PUBLIC_FIREBASE_EMULATOR=1 pnpm dev        # o site passa a usar os emuladores
node scripts/test-firestore-rules.mjs            # regras
```

O firebase-tools 15 exige Java 25; a versão 14 funciona com Java 21. Para os avisos, dá para usar um SMTP local: `python3 -m aiosmtpd -n -l 127.0.0.1:2525` com `SMTP_PASS=x SMTP_HOST=127.0.0.1 SMTP_PORT=2525`.

Fluxo testado de ponta a ponta (Playwright contra os emuladores):

- primeiro acesso e confirmação do admin;
- cadastro de cliente e criação de projeto;
- login do cliente, 2 comentários e pedido de refação;
- publicação da V2;
- 3 e-mails de aviso recebidos no SMTP local;
- link de senha quebrado colado em `/cliente/acao`, com senha criada e painel aberto.

`next build` passa. O ESLint nos arquivos novos passa sem erros. O `pnpm lint` do repositório inteiro já falhava antes deste PR (14 erros em arquivos antigos).

Não testado: a reprodução do vídeo do YouTube (o ambiente de teste bloqueia o YouTube, então os timecodes nos testes ficaram em 00:00) e o envio real pela Hostinger.

## 10. Riscos e pontos em aberto, para o auditor

1. **O vídeo não listado não é privado.** Quem tiver o ID ou o link do YouTube assiste sem login, e o ID aparece no navegador do cliente logado. É a troca aceita para ter custo zero.
2. **Cadastro aberto no Firebase Auth.** Qualquer pessoa pode criar uma conta pela API pública. Ela não vê nada, pelas regras, mas consome cota. Avaliar se vale bloquear o cadastro público (Identity Platform) ou pôr um limite.
3. **A rota de avisos não tem limite de taxa.** Um cliente pode chamar de novo e repetir o e-mail da própria decisão, e o admin pode repetir o aviso de versão. Não há como forjar o conteúdo.
4. **O e-mail sai pelo SMTP da caixa contato@.** A senha fica numa variável da Vercel. Avaliar uma senha de aplicativo, ou uma caixa só para envio.
5. **A identidade de admin depende de um e-mail fixo + `email_verified`.** Uma alternativa é usar custom claims, o que exigiria Admin SDK ou Cloud Functions, fora do plano gratuito para Functions.
6. **A proteção contra exclusão do banco Firestore não foi ligada.** O banco foi criado pelo `firebase deploy`. Não há backup agendado, porque backups exigem faturamento.
7. **Substituir uma versão ainda sem decisão** mantém os comentários dela no vídeo novo.
8. **Projeto Vercel no plano Hobby.** Conferir os termos de uso comercial.
9. **Sobra para limpar:** por engano, foi criado um web app "fabian.art.br" no projeto Firebase `ocodigobrasil-site`. Ele não é usado e pode ser apagado em Configurações do projeto > Seus apps.
10. **As regras e o código foram feitos com assistente de IA (Claude Code)** e testados como descrito acima. Recomenda-se revisar `firestore.rules` e a rota de avisos com atenção.

## 11. Histórico de commits (branch do PR #18)

- `8a3445b`: protótipo com dados de exemplo no navegador.
- `6c240ea`: cadastro de cliente no protótipo.
- `a7f7d96`: Firebase real, regras, convites e avisos por e-mail.
- `0c192fe`: página própria para os links dos e-mails.
- (este commit): este dossiê e o script de testes das regras.
