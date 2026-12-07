# Forja · App de Treino & Evolução (iOS PWA + Google Sheets + Instinct)

App mobile-first feito para rodar no **iPhone 17 Pro** sem custo de App Store (PWA via Safari), com suporte offline na academia, treinos genéricos prontos, importador de fichas geradas por IA e sincronização bidirecional com **Google Sheets** e **Instinct (WhatsApp + Sheets + GitHub)**.

## Funcionalidades

- **Treinar (`/`)**: Fichas genéricas prontas (Push/Pull/Legs, Upper/Lower, Full Body), troca rápida de treino A/B/C, histórico da última carga ao lado da série, teclado numérico iOS, timer de descanso automático (com som e vibração) e fila offline em IndexedDB.
- **Fichas (`/fichas`)**: Importador "copia e cola" para fichas geradas por IA em JSON, Markdown/texto ou CSV, importação direta via link de arquivo no GitHub e prompt pronto para copiar pro seu agente de treino.
- **Evolução (`/evolucao`)**: Gráficos de Carga Máxima, 1RM Estimado (Epley) e Volume Total, Recordes Pessoais (PRs), distribuição por grupo muscular (30 dias) e registro de peso/medidas.
- **Instinct (`/conectar`)**: Ponte gratuita via Google Apps Script (`google-apps-script/Code.gs`) ou Service Account para compartilhar a mesma base no Google Sheets com o Instinct.

## Como publicar grátis e instalar no iPhone 17 Pro

1. Suba este projeto para um repositório no **GitHub**.
2. Conecte o repositório na **Vercel** (plano Hobby gratuito) e faça o deploy.
3. No **iPhone 17 Pro**, abra a URL no **Safari** → toque em **Compartilhar** → **Adicionar à Tela de Início**.
   - Funciona como app em tela cheia, com ícone próprio e sem expirar a cada 7 dias (custo R$ 0).

## Como conectar ao Google Sheets + Instinct

Veja o guia detalhado em [INSTINCT_INTEGRATION.md](./INSTINCT_INTEGRATION.md) ou siga o passo a passo dentro da aba **Instinct** (`/conectar`) do próprio app.

## Desenvolvimento local

```bash
npm install
npm run dev
```

Para rodar testes e verificação de produção:

```bash
npm test
npm run typecheck
npm run build
```
