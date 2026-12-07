# Catálogo & Contrato Técnico do App Forja

Documento de referência da skill `forja-coach` com os nomes oficiais de exercícios, valores permitidos e colunas do Google Sheets.

---

## 1. Catálogo Oficial de Exercícios do Forja

Use estes nomes exatos sempre que prescrever algum deles, para preservar o vínculo com histórico de cargas, PRs, gráficos de evolução e guias de execução no app:

| `exerciseId` | Nome oficial (`name`) | `muscleGroup` |
|---|---|---|
| `supino-reto-barra` | Supino Reto Barra | Peito |
| `supino-inclinado-halter` | Supino Inclinado Halter | Peito |
| `crucifixo-maquina` | Crucifixo Máquina (Peck Deck) | Peito |
| `desenvolvimento-halter` | Desenvolvimento Halter | Ombros |
| `elevacao-lateral-halter` | Elevação Lateral Halter | Ombros |
| `triceps-corda` | Tríceps Corda na Polia | Tríceps |
| `triceps-frances-polia` | Tríceps Francês Polia | Tríceps |
| `puxada-frontal` | Puxada Frontal Pronada | Costas |
| `remada-curvada-barra` | Remada Curvada Barra | Costas |
| `remada-baixa-triangulo` | Remada Baixa Triângulo | Costas |
| `face-pull` | Face Pull na Polia | Ombros |
| `rosca-direta-barra-w` | Rosca Direta Barra W | Bíceps |
| `rosca-martelo-halter` | Rosca Martelo Halter | Bíceps |
| `agachamento-livre` | Agachamento Livre Barra | Quadríceps |
| `leg-press-45` | Leg Press 45° | Quadríceps |
| `cadeira-extensora` | Cadeira Extensora | Quadríceps |
| `stiff-barra` | Stiff com Barra / Halteres | Posterior |
| `mesa-flexora` | Mesa / Cadeira Flexora | Posterior |
| `elevacao-pelvica` | Elevação Pélvica (Hip Thrust) | Glúteos |
| `panturrilha-em-pe` | Panturrilha em Pé na Máquina | Panturrilha |
| `abdominal-infra-cabo` | Abdominal Crunch na Polia / Solo | Core |
| `prancha-isometrica` | Prancha Isométrica | Core |

*(Exercícios adicionais fora da lista podem ser prescritos normalmente com nome descritivo em português e um dos `muscleGroup` válidos.)*

---

## 2. Valores Permitidos

- **`muscleGroup`**: `Peito` | `Costas` | `Ombros` | `Bíceps` | `Tríceps` | `Quadríceps` | `Posterior` | `Glúteos` | `Panturrilha` | `Core` | `Cardio` | `Outro`
- **`weekdays`**: `"seg"` | `"ter"` | `"qua"` | `"qui"` | `"sex"` | `"sab"` | `"dom"`

---

## 3. Estrutura da Planilha Google Sheets (caso o usuário compartilhe ou exporte)

- **`Planos_Treino`**: ficha ativa e divisão semanal (`plan_id`, `plan_name`, `is_active`, `day_id`, `day_name`, `day_order`, `exercise_order`, `exercise_id`, `exercise_name`, `muscle_group`, `target_sets`, `target_reps`, `rest_seconds`, `notes`, `updated_at`, `weekdays`).
- **`Sessoes_Log`**: histórico de todas as séries executadas via app ou via Instinct no WhatsApp (`log_id`, `date`, `timestamp`, `source`, `plan_id`, `day_name`, `exercise_id`, `exercise_name`, `set_number`, `weight_kg`, `reps`, `rpe`, `status`, `notes`).
- **`Medidas_Evolucao`**: peso corporal, % gordura e cintura (`entry_id`, `date`, `weight_kg`, `body_fat_pct`, `waist_cm`, `notes`, `source`).
