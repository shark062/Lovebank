# Lovebank — como colocar no ar de graça

Stack: React + Vite (front) e Express (back) no mesmo serviço, banco Postgres no Neon. Tudo no plano gratuito.

## 1. Criar o banco no Neon (grátis)

1. Crie uma conta em neon.tech e um projeto novo.
2. Copie a **Connection string** (formato `postgresql://usuario:senha@.../lovebank?sslmode=require`).
3. Guarde essa string — ela é o `DATABASE_URL`.

## 2. Subir o código para o GitHub

O projeto já está no GitHub. Depois de revisar as alterações locais, faça commit e push para o repositório (o deploy NÃO foi feito automaticamente).

## 3. Criar o serviço no Render (grátis)

1. Crie uma conta em render.com e clique em **New → Web Service**.
2. Conecte o repositório do Lovebank no GitHub.
3. O arquivo `render.yaml` já define: build `npm install && npm run build`, start `npm run start`, plano free.
4. Em **Environment Variables**, configure:
   - `DATABASE_URL` = a connection string do Neon
   - `JWT_SECRET` = uma senha longa e aleatória (só você sabe)
   - `JWT_REFRESH_SECRET` = outra senha longa e aleatória, diferente da anterior
   - `NODE_ENV` = `production`
5. Clique em **Create Web Service** e aguarde o primeiro deploy.

> Atenção: no plano free do Render o serviço "dorme" após um tempo sem uso e demora alguns segundos para acordar no primeiro acesso.

## 4. Criar as tabelas no banco

Com o `DATABASE_URL` configurado localmente (copie `.env.example` para `.env` e preencha), rode:

```bash
npm run db:push
```

Isso cria as tabelas do `shared/schema.ts`, incluindo `couples`, `couple_members` e `couple_messages` do chat, além das novas `password_resets`, `recurring_transactions` e `expense_approvals`.

## 5. Testar

1. Abra a URL do Render.
2. Crie uma conta e faça login.
3. Para testar o chat do casal: crie uma segunda conta (outro navegador/aba anônima), crie o casal na primeira conta, copie o código de 6 letras e entre com ele na segunda conta.
4. Teste texto, foto, voz (permite o microfone) e sticker.

## Chat do casal: foto, voz e figurinhas

- **Texto, foto e voz** funcionam sem nenhum serviço extra: foto é comprimida no aparelho (máx. 800px, JPEG ~80%, ~2 MB) e a voz é gravada com o MediaRecorder do navegador (WebM/Opus, sem limite de tempo no app — teto técnico de ~50 MB por áudio). Tudo é salvo em base64 no banco Neon.
- **Stickers**: o app já vem com um pack embutido (emoji grandes com animação CSS). Além disso, cada casal pode importar as próprias figurinhas (PNG/WebP/JPG, máx. 512x512) pelo botão "Adicionar figurinha" no picker — a figurinha passa a aparecer no picker dos dois. Pacotes proprietários de outros apps não são copiados automaticamente; o usuário traz o arquivo dele.
- **Busca de GIF (opcional)**: só funciona se `VITE_TENOR_API_KEY` estiver definida no build. Sem a chave, o app funciona normalmente e nenhuma chamada é feita.

## Variáveis de ambiente

Veja `.env.example`. Nunca commite o `.env` real.

**Recuperação de senha por e-mail (opcional):** sem `SMTP_*` configurado, o "Esqueci a senha" não envia e-mail e a tela avisa isso — a troca de senha logado continua funcionando. Para ativar, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` e `APP_URL` (endereço público do app, usado no link do e-mail).
