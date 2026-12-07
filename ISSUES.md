# Issues & Melhorias Pendentes — Forja

Lista de ideias e evoluções futuras para decidirmos depois se vale implementar.

---

## Pendentes

### 1. Suporte a Exercícios Conjugados (Bi-set / Tri-set / Superset)
- **Status:** Pendente (para decidir depois)
- **Contexto:** Hoje o modo Passo a Passo mostra 1 exercício por tela e dispara o timer de descanso logo após marcar ✓ em cada série. Em conjugados (bi-set/tri-set), o aluno faz 2 ou 3 exercícios em sequência antes de descansar.
- **Proposta quando formos implementar:**
  - Adicionar campo opcional `supersetGroup` (ex.: `"Bi-set 1"`) no tipo `PlanExercise`, no JSON de importação, na skill `forja-coach` (`SKILL.md`) e na coluna `superset_group` da aba `Planos_Treino` no Google Sheets (`Code.gs`).
  - No modo Passo a Passo (`/treino`), exibir todos os exercícios do mesmo `supersetGroup` juntos na mesma etapa com badge **Conjugado / Bi-set**.
  - Disparar o timer de descanso somente ao concluir o último exercício da série do bloco conjugado (respeitando `restSeconds: 0` nos anteriores).

---

### 2. Anamnese completa de "Primeiro Treino" na Skill `forja-coach`
- **Status:** Pendente / Opcional
- **Contexto:** Na Etapa 1 de `.agents/skills/forja-coach/SKILL.md`, explicitar perguntas simples (idade, sexo, peso, altura, histórico prévio, rotina/sono) para casos em que ainda não há histórico de cargas, deixando explícito para não exigir `% de gordura` ou dobras.

---

### 3. Trava opcional de PIN para acesso ao app
- **Status:** Pendente / Somente se precisar no futuro
- **Contexto:** Hoje os dados pessoais e a URL do Apps Script ficam salvos apenas localmente no iPhone, então terceiros que abrirem o link da Vercel veem só as fichas genéricas vazias. Só será necessário adicionar PIN de 4 dígitos se um dia `APPS_SCRIPT_URL` / `APPS_SCRIPT_TOKEN` forem colocados nas Environment Variables da Vercel.

---

### 4. Conexão com o Garmin (Garmin Connect / Saúde & Atividades)
- **Status:** Próxima prioridade
- **Contexto:** Integrar dados do relógio Garmin no Forja e na planilha Google Sheets (e disponibilizar esses sinais para a skill `forja-coach` e para o Instinct ajustarem recuperação/volume).
- **Pontos a avaliar quando formos implementar:**
  - Quais métricas trazer: atividades registradas (musculação, corrida/cardio), frequência cardíaca média/máxima, calorias, sono/Body Battery/HRV e passos.
  - Melhor caminho gratuito e confiável: avaliar ponte via exportação/sync Garmin Connect, Apple Saúde (Atalhos do iOS enviando para o webhook/Sheets) ou script agendado gravando em uma nova aba (ex.: `Garmin_Saude`) na planilha.
  - Exibição no Dashboard inicial e na aba **Evolução** (cards de recuperação/sono/FC e cardios no calendário semanal).
