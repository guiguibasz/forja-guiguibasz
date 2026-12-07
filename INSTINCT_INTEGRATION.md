# Integração com Instinct (WhatsApp + Google Sheets + GitHub)

Este documento foi estruturado tanto para você quanto para o próprio **Instinct** ler via GitHub e saber exatamente como ler fichas, registrar séries durante o treino e atualizar planos sem quebrar o app.

---

## 1. Contrato da Planilha Google Sheets

A planilha usa **4 abas**. O script `google-apps-script/Code.gs` cria todas automaticamente ao rodar `setupSheet()`.

### Aba `Sessoes_Log` (onde o Instinct escreve durante o treino)

Colunas na linha 1:
`log_id | date | timestamp | source | plan_id | day_name | exercise_id | exercise_name | set_number | weight_kg | reps | rpe | status | notes`

Regras amigáveis para o agente:
- **`source`**: preencher com `"instinct"`.
- **`date`**: formato `YYYY-MM-DD` (ex: `2026-12-04`).
- **`exercise_name`**: nome em português (ex: `Supino Reto Barra`, `Puxada Frontal Pronada`, `Agachamento Livre Barra`).
- **`set_number`**: `1`, `2`, `3`, `4` (uma linha por série registrada).
- **`weight_kg`**: número em kg (aceita ponto ou vírgula, ex: `30` ou `32.5`).
- **`reps`**: número inteiro de repetições concluídas.
- **`rpe`** *(opcional)*: escala de esforço `1` a `10`.
- **`status`**: `"done"` (ou `"skipped"`).
- **`log_id` e `exercise_id`** *(opcionais para o Instinct)*: se o Instinct deixar em branco ao adicionar linhas rapidamente pelo WhatsApp, o app gera automaticamente um ID estável e faz o match pelo nome do exercício!

### Aba `Planos_Treino` (ficha ativa e fichas salvas)

Colunas na linha 1:
`plan_id | plan_name | is_active | day_id | day_name | day_order | exercise_order | exercise_id | exercise_name | muscle_group | target_sets | target_reps | rest_seconds | notes | updated_at | weekdays`

- **`weekdays`**: dias da semana separados por vírgula (`seg`, `ter`, `qua`, `qui`, `sex`, `sab`, `dom`). Ex: `seg,qui` para o Treino A, `ter,sex` para o Treino B. Dias não atribuídos aparecem no calendário do app como **Descanso**.
- Para trocar a ficha ativa diretamente pela planilha, defina `is_active = TRUE` nas linhas do novo plano e `FALSE` nas dos planos antigos.
- Para ajustar cargas/séries/reps de um treino futuro, basta editar `target_sets`, `target_reps`, `rest_seconds` ou `notes` na aba `Planos_Treino`.

### Aba `Medidas_Evolucao`

Colunas: `entry_id | date | weight_kg | body_fat_pct | waist_cm | notes | source`

---

## 2. Integração via GitHub (Fichas geradas por IA)

Como o Instinct também se conecta ao **GitHub**, você ou seu agente podem salvar novas fichas como JSON na pasta `plans/` (ex: `plans/minha-ficha.json`) seguindo o modelo:

```json
{
  "name": "Hipertrofia ABCD · Bloco 1",
  "description": "Foco em progressão de carga",
  "durationWeeks": 6,
  "days": [
    {
      "name": "Treino A · Peito e Tríceps",
      "focus": "Empurrar",
      "weekdays": ["seg", "qui"],
      "exercises": [
        {
          "name": "Supino Reto Barra",
          "muscleGroup": "Peito",
          "targetSets": 4,
          "targetReps": "6-8",
          "restSeconds": 120,
          "notes": "2 reps na reserva"
        }
      ]
    }
  ]
}
```

Depois basta abrir o app -> **Fichas** -> **Importar Ficha** e colar o link do arquivo no GitHub (`github.com/.../blob/...`) ou colar o texto/JSON direto.

---

## 3. Exemplos de mensagens para mandar ao Instinct no WhatsApp

- **Registrar série durante o treino:**
  > "Instinct, na planilha de treino na aba Sessoes_Log, registra pra hoje: Supino Reto Barra, 4 séries — série 1: 80kg x 10, série 2: 80kg x 9, série 3: 80kg x 8, série 4: 75kg x 10, RPE 8, source instinct."
- **Tirar dúvida de execução:**
  > "Qual a execução correta e principais erros do Stiff com Barra? Lê minha ficha na planilha pra ver quantas séries eu tenho hoje."
- **Atualizar ficha:**
  > "Lê o arquivo `INSTINCT_INTEGRATION.md` no meu repo do GitHub e cria um novo plano Upper/Lower de 4 dias na aba `Planos_Treino` da minha planilha."
