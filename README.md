# Sola — app de musculação e corrida de rua (antigo Meu Treino)

App instalável no celular (PWA) com:

- tela de login no estilo dos apps atuais: **Continuar com Google**, entrar com e-mail, criar conta e recuperar senha;
- **cadastro inicial** para quem cria conta: 10 perguntas (objetivo, experiência, dias e tempo, local, corrida, prioridades, exercícios que não curte, dores, PAR-Q e idade) que montam a semana de musculação e corrida daquela conta;
- ficha de treino com animação dos exercícios, troca por exercícios do mesmo músculo, gerador de treino e cronômetro de descanso;
- registro de carga e repetições por série, com sugestão automática de progressão;
- painel **Evolução** (volume semanal, gráfico por exercício, séries por músculo, consistência e recordes) e histórico completo;
- dados salvos no Firestore, ligados à sua conta, e funcionamento sem internet (sincroniza quando a conexão volta).

Tudo roda no plano gratuito (Spark) do Firebase, sem cartão.

---

## 1. O que você precisa

- Uma conta Google.
- **Node.js** (versão LTS) instalado no computador: https://nodejs.org

## 2. Criar o projeto no Firebase

1. Acesse https://console.firebase.google.com e clique em **Criar um projeto**.
2. Dê o nome `meu-treino` (o Firebase pode acrescentar um sufixo, como `meu-treino-a1b2c`). Esse é o **ID do projeto**: anote.
3. O Google Analytics é opcional e pode ficar desativado.

## 3. Ativar o login

1. No menu, vá em **Criação > Authentication** e clique em **Vamos começar**.
2. Na aba **Método de login**, ative:
   - **Google**: escolha o seu e-mail como e-mail de suporte e salve;
   - **E-mail/senha**: ative a primeira opção e salve.

## 4. Criar o banco de dados

1. Vá em **Criação > Firestore Database** e clique em **Criar banco de dados**.
2. Local: **southamerica-east1 (São Paulo)**.
3. Comece no **modo de produção**. As regras de segurança deste projeto (`firestore.rules`) são publicadas no passo 6: cada pessoa só lê e grava os próprios dados.

## 5. Ligar o app ao seu projeto (já feito neste pacote)

1. Clique na engrenagem > **Configurações do projeto** > em **Seus apps**, clique no ícone **`</>`** (Web).
2. Apelido: `Meu Treino`. Pode deixar a opção de Hosting desmarcada. Clique em **Registrar app**.
3. Copie o bloco `firebaseConfig` que aparece e cole em **`public/js/firebase-config.js`**, substituindo os valores de exemplo.
4. Abra o arquivo **`.firebaserc`** e troque `SEU-PROJETO` pelo ID do projeto.

## 6. Publicar

No terminal, dentro da pasta do projeto (onde está o `firebase.json`):

```bash
npm install -g firebase-tools
firebase login
firebase deploy
```

O `firebase deploy` publica o app (Hosting) e as regras do banco. No fim ele mostra o endereço, por exemplo `https://meu-treino-a1b2c.web.app`.

## 7. Abrir e instalar no celular

Abra pelo endereço **`https://meu-treino-e4122.firebaseapp.com`**: é o mesmo domínio do `authDomain`. No iPhone, isso garante que o login com Google volte direto para o app. O endereço `.web.app` também funciona, principalmente no computador.

- **iPhone (Safari):** toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
- **Android (Chrome):** toque no menu **⋮** e depois em **Instalar app**. O botão **Instalar no celular**, na tela de Perfil, também abre essa opção.

Depois disso, o Meu Treino abre em tela cheia, com ícone próprio e sem a barra do navegador.

## 8. Como atualizar o app

1. Edite os arquivos dentro de `public/`.
2. Em `public/sw.js`, troque `meutreino-v1` por `meutreino-v2` (depois `v3`, e assim por diante), para os celulares baixarem a versão nova.
3. Rode `firebase deploy` de novo.

Para testar no computador antes de publicar: `npx serve public` e abra o endereço `http://localhost:...` (o `localhost` já vem autorizado no login).

## Onde ficam os dados

| Caminho no Firestore | O que guarda |
| --- | --- |
| `users/{uid}` | plano gerado pelo cadastro (`plan`, com as respostas em `plan.ans`), plano anterior para desfazer (`prev`), trocas de exercício, treinos gerados e início do plano de corrida |
| `users/{uid}/sessions/{AAAA-MM-DD-dia}` | um treino registrado: exercícios, carga, repetições, séries concluídas e corrida |

`{uid}` é o identificador da sua conta. As regras em `firestore.rules` bloqueiam qualquer acesso aos dados de outra conta.

**Cadastro e plano de cada conta.** Conta nova (sem documento em `users/{uid}`) passa pelo cadastro antes de abrir o app; o documento só é criado quando a pessoa termina. Conta que já existia sem `plan` continua no plano original de `data.js`. No Perfil, **Refazer avaliação** gera um plano novo (o histórico continua) e **Voltar ao plano anterior** desfaz a última troca. Para compartilhar, basta mandar o endereço do app: qualquer pessoa pode criar conta.

## Estrutura do projeto

```
firebase.json            configuração do Hosting e do Firestore
.firebaserc              ID do projeto
firestore.rules          regras de segurança do banco
public/index.html        telas (login, treino, evolução, perfil)
public/css/app.css       visual
public/js/app.js         lógica do app, progressão, painel e login
public/js/data.js        plano original, lista de exercícios por músculo e plano de corrida
public/js/plano.js       monta o plano a partir das respostas do cadastro
public/js/cadastro.js    telas do cadastro (perguntas e resumo do plano)
public/js/run.js         ritmos de corrida e roteiro da corrida guiada
public/js/fb.js          inicialização do Firebase
public/js/firebase-config.js   sua configuração (passo 5)
public/sw.js             funcionamento offline
public/manifest.webmanifest    nome, cores e ícones do app instalado
public/img/              fotos dos exercícios (Free Exercise DB, domínio público)
```

## Problemas comuns

- **Aparece "Falta configurar o Firebase":** a configuração do passo 5 não foi colada em `public/js/firebase-config.js`, ou o deploy foi feito antes disso.
- **"Este endereço não está autorizado no Firebase":** em **Authentication > Configurações > Domínios autorizados**, adicione o endereço que você está usando.
- **O login com Google não volta para o app no iPhone:** abra e instale o app pelo endereço `https://meu-treino-e4122.firebaseapp.com` (passo 7).
- **"Esse tipo de login não está ativado":** volte ao passo 3 e ative Google e E-mail/senha.
- **O celular continua com a versão antiga:** confira se trocou a versão em `sw.js` (passo 8), feche o app e abra de novo.

## Conectar o Strava (funções do Firebase)

As corridas gravadas no Strava entram sozinhas no Sola. A chave secreta do Strava fica num servidor (Cloud Functions), por isso o projeto precisa do plano **Blaze**.

> Enquanto o projeto estiver no plano Spark, o `firebase.json` fica **sem** o bloco `functions` e sem a rota `/strava/callback`, para o `firebase deploy` funcionar. Depois de ativar o Blaze, volte os dois (a rota fica antes do `"**"`):
>
> ```json
> "rewrites": [{ "source": "/strava/callback", "function": { "functionId": "stravaCallback", "region": "southamerica-east1" } }, { "source": "**", "destination": "/index.html" }]
> "functions": [{ "source": "functions", "codebase": "default", "ignore": ["node_modules", ".git", "firebase-debug.log", "firebase-debug.*.log", "*.local"] }]
> ```

1. **Firebase › Fazer upgrade › Blaze.** Cadastre o cartão e crie o alerta de orçamento que o Firebase sugere (ex.: R$ 5).
2. **Strava › https://www.strava.com/settings/api › Criar app.**
   - Nome: Sola · Categoria: Training · Site: `https://meu-treino-e4122.firebaseapp.com`
   - Domínio de retorno de autorização: `meu-treino-e4122.firebaseapp.com`
   - Anote o **Client ID** e o **Client Secret**.
3. Em `functions/.env`, troque `COLE_AQUI` pelo Client ID.
4. No terminal, na pasta do projeto:
   ```
   cd functions
   npm install
   cd ..
   firebase functions:secrets:set STRAVA_CLIENT_SECRET
   firebase deploy
   ```
   (o segundo comando pede o Client Secret; cole e tecle Enter)
5. No app: **Perfil › Conectar com o Strava**.

Como funciona: `stravaStart` gera o link de autorização, o Strava volta em `/strava/callback` (rota do Hosting para a função `stravaCallback`), que guarda os tokens em `stravaTokens/{uid}` — coleção que o app não lê. `stravaSync` devolve só as corridas (Run, TrailRun, VirtualRun) e o app grava em `users/{uid}/sessions`. `stravaDisconnect` avisa o Strava e apaga os tokens.
