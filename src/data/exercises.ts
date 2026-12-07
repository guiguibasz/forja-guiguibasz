import type { ExerciseDefinition, MuscleGroup } from "@/types/workout";

/**
 * Curated Portuguese exercise library with execution cues, common mistakes,
 * and search aliases so Instinct logs and AI-imported plans match cleanly.
 */
export const BASE_EXERCISES: ExerciseDefinition[] = [
  {
    id: "supino-reto-barra",
    name: "Supino Reto Barra",
    aliases: ["supino reto", "bench press", "supino barra"],
    muscleGroup: "Peito",
    equipment: "Barra e Banco Reto",
    cues: [
      "Retraia as escápulas e mantenha os pés firmes no chão",
      "Desça a barra de forma controlada até tocar a linha média do peito",
      "Cotovelos a ~45° do tronco, sem abrir em 90°",
    ],
    commonMistakes: [
      "Quicar a barra no peito",
      "Perder a base escapular ou levantar o quadril do banco",
    ],
    youtubeQuery: "como fazer supino reto barra execucao correta",
  },
  {
    id: "supino-inclinado-halter",
    name: "Supino Inclinado Halter",
    aliases: ["supino inclinado", "supino inclinado com halteres", "incline dumbbell press"],
    muscleGroup: "Peito",
    equipment: "Halteres e Banco 30°",
    cues: [
      "Ajuste o banco entre 30° e 45° para priorizar feixe clavicular",
      "Desça alongando bem o peitoral mantendo antebraços verticais",
      "Empurre em arco suave sem bater os halteres no topo",
    ],
    commonMistakes: [
      "Banco inclinado demais (acima de 45° vira ombro)",
      "Encurtar a amplitude na descida",
    ],
    youtubeQuery: "supino inclinado halteres execucao correta",
  },
  {
    id: "crucifixo-maquina",
    name: "Crucifixo Máquina (Peck Deck)",
    aliases: ["peck deck", "voador", "crucifixo", "crucifixo maquina"],
    muscleGroup: "Peito",
    equipment: "Máquina Peck Deck",
    cues: [
      "Ajuste o banco para as mãos ficarem na altura do meio do peito",
      "Mantenha leve flexão nos cotovelos e peito aberto",
      "Controle a volta por 2 segundos até sentir alongamento seguro",
    ],
    commonMistakes: [
      "Projetar os ombros para frente no fechamento",
      "Soltar o peso rápido na fase excêntrica",
    ],
    youtubeQuery: "peck deck voador peito execucao",
  },
  {
    id: "desenvolvimento-halter",
    name: "Desenvolvimento Halter",
    aliases: ["desenvolvimento", "ombro halter", "shoulder press"],
    muscleGroup: "Ombros",
    equipment: "Halteres e Banco 75-85°",
    cues: [
      "Cotovelos levemente à frente do plano do tronco (plano escapular)",
      "Empurre acima da cabeça mantendo abdômen travado",
      "Desça até os halteres chegarem perto da linha das orelhas",
    ],
    commonMistakes: [
      "Hiperestender a lombar para empurrar carga excessiva",
      "Bater os halteres no topo",
    ],
    youtubeQuery: "desenvolvimento halteres ombro execucao",
  },
  {
    id: "elevacao-lateral-halter",
    name: "Elevação Lateral Halter",
    aliases: ["elevacao lateral", "lateral raise"],
    muscleGroup: "Ombros",
    equipment: "Halteres",
    cues: [
      "Incline o tronco ~10° à frente e lidere o movimento pelos cotovelos",
      "Suba até a altura dos ombros sem encolher o trapézio",
      "Controle a descida sem deixar o halter bater na perna",
    ],
    commonMistakes: [
      "Usar impulso do quadril para jogar o peso",
      "Encolher os ombros em direção às orelhas",
    ],
    youtubeQuery: "elevacao lateral halteres execucao correta",
  },
  {
    id: "triceps-corda",
    name: "Tríceps Corda na Polia",
    aliases: ["triceps corda", "triceps polia", "rope pushdown"],
    muscleGroup: "Tríceps",
    equipment: "Polia Alta + Corda",
    cues: [
      "Trave os cotovelos ao lado das costelas",
      "Estenda completamente o cotovelo abrindo a corda no final",
      "Suba apenas até ~90° mantendo tensão contínua",
    ],
    commonMistakes: [
      "Deixar os cotovelos irem para frente e para trás",
      "Jogar o peso do corpo em cima da corda",
    ],
    youtubeQuery: "triceps corda polia execucao",
  },
  {
    id: "triceps-frances-polia",
    name: "Tríceps Francês Polia",
    aliases: ["triceps frances", "overhead triceps", "frances polia"],
    muscleGroup: "Tríceps",
    equipment: "Polia + Corda",
    cues: [
      "Mantenha cotovelos apontados para cima/frente e estáveis",
      "Alongue bem a cabeça longa do tríceps atrás da cabeça",
      "Estenda firme sem abrir demais os cotovelos",
    ],
    commonMistakes: [
      "Arqueamento excessivo da lombar",
      "Amplitude curta atrás da cabeça",
    ],
    youtubeQuery: "triceps frances na polia execucao",
  },
  {
    id: "puxada-frontal",
    name: "Puxada Frontal Pronada",
    aliases: ["puxada frontal", "puxada alta", "pulldown", "lat pulldown"],
    muscleGroup: "Costas",
    equipment: "Polia Alta",
    cues: [
      "Inicie deprimindo as escápulas (ombros longe das orelhas)",
      "Puxe a barra em direção à parte superior do peito",
      "Suba controlando até estender os braços quase por completo",
    ],
    commonMistakes: [
      "Balançar o tronco lá atrás para roubar carga",
      "Puxar só com bíceps sem encaixar as escápulas",
    ],
    youtubeQuery: "puxada frontal aberta execucao correta",
  },
  {
    id: "remada-curvada-barra",
    name: "Remada Curvada Barra",
    aliases: ["remada curvada", "barbell row", "remada barra"],
    muscleGroup: "Costas",
    equipment: "Barra Livre",
    cues: [
      "Tronco inclinado ~45°, coluna neutra e abdômen firme",
      "Puxe a barra na direção do umbigo fechando as escápulas",
      "Controle a descida sem perder a postura da lombar",
    ],
    commonMistakes: [
      "Arredondar a lombar durante a série",
      "Levantar o tronco inteiro a cada repetição",
    ],
    youtubeQuery: "remada curvada barra execucao correta",
  },
  {
    id: "remada-baixa-triangulo",
    name: "Remada Baixa Triângulo",
    aliases: ["remada baixa", "remada sentada", "seated cable row"],
    muscleGroup: "Costas",
    equipment: "Polia Baixa + Triângulo",
    cues: [
      "Mantenha o peito erguido e tronco quase estável",
      "Puxe o triângulo até a linha do abdômen esmagando as escápulas",
      "Alongue os ombros à frente com controle antes de puxar novamente",
    ],
    commonMistakes: [
      "Usar balanço exagerado para trás",
      "Elevar os ombros durante a puxada",
    ],
    youtubeQuery: "remada baixa triangulo execucao",
  },
  {
    id: "face-pull",
    name: "Face Pull na Polia",
    aliases: ["face pull", "crucifixo inverso polia"],
    muscleGroup: "Ombros",
    equipment: "Polia Alta + Corda",
    cues: [
      "Polia na altura dos olhos ou testa",
      "Puxe a corda em direção à testa abrindo os cotovelos e rotacionando externamente",
      "Segure 1 segundo na contração de posterior de ombro",
    ],
    commonMistakes: [
      "Colocar carga alta demais e usar impulso",
      "Puxar para o queixo em vez da testa",
    ],
    youtubeQuery: "face pull polia execucao correta",
  },
  {
    id: "rosca-direta-barra-w",
    name: "Rosca Direta Barra W",
    aliases: ["rosca direta", "biceps barra", "barbell curl"],
    muscleGroup: "Bíceps",
    equipment: "Barra W",
    cues: [
      "Cotovelos fixos ao lado do corpo, sem jogar para trás",
      "Suba até contração máxima e desça em 2 segundos até quase estender",
      "Punhos neutros e firmes",
    ],
    commonMistakes: [
      "Balançar o quadril para subir a barra",
      "Subir os cotovelos demais na metade do movimento",
    ],
    youtubeQuery: "rosca direta barra w execucao",
  },
  {
    id: "rosca-martelo-halter",
    name: "Rosca Martelo Halter",
    aliases: ["rosca martelo", "hammer curl"],
    muscleGroup: "Bíceps",
    equipment: "Halteres",
    cues: [
      "Pegada neutra (palmas voltadas uma para outra) durante todo o movimento",
      "Evite rodar o tronco ao alternar ou fazer simultâneo",
      "Controle a descida até alongar o braquial",
    ],
    commonMistakes: [
      "Usar impulso dos ombros",
      "Encurtar a descida",
    ],
    youtubeQuery: "rosca martelo halteres execucao",
  },
  {
    id: "agachamento-livre",
    name: "Agachamento Livre Barra",
    aliases: ["agachamento", "agachamento livre", "squat", "back squat"],
    muscleGroup: "Quadríceps",
    equipment: "Rack + Barra",
    cues: [
      "Respire fundo no abdômen (bracing) antes de iniciar a descida",
      "Joelhos acompanham a linha das pontas dos pés",
      "Desça até quebrar a paralela mantendo calcanhares plantados",
    ],
    commonMistakes: [
      "Joelhos entrarem para dentro (valgo dinâmico)",
      "Tirar os calcanhares do chão ou arredondar o final da lombar",
    ],
    youtubeQuery: "agachamento livre barra execucao correta",
  },
  {
    id: "leg-press-45",
    name: "Leg Press 45°",
    aliases: ["leg press", "leg 45"],
    muscleGroup: "Quadríceps",
    equipment: "Máquina Leg Press 45°",
    cues: [
      "Pés firmes na plataforma na largura dos ombros",
      "Desça o máximo possível SEM descolar o quadril/lombar do encosto",
      "Empurre sem travar completamente os joelhos no topo",
    ],
    commonMistakes: [
      "Tirar o bumbum do banco no fundo do movimento",
      "Travar o joelho em hiperextensão",
    ],
    youtubeQuery: "leg press 45 execucao correta",
  },
  {
    id: "cadeira-extensora",
    name: "Cadeira Extensora",
    aliases: ["extensora", "cadeira extensora", "leg extension"],
    muscleGroup: "Quadríceps",
    equipment: "Máquina Extensora",
    cues: [
      "Alinhe o eixo da máquina com a lateral do joelho",
      "Segure 1 segundo no topo com contração firme do quadríceps",
      "Desça controlado sem deixar os pesos baterem",
    ],
    commonMistakes: [
      "Levantar o quadril do assento com muita carga",
      "Chutar o peso usando impulso",
    ],
    youtubeQuery: "cadeira extensora execucao",
  },
  {
    id: "stiff-barra",
    name: "Stiff com Barra / Halteres",
    aliases: ["stiff", "romanian deadlift", "rdl"],
    muscleGroup: "Posterior",
    equipment: "Barra ou Halteres",
    cues: [
      "Joelhos levemente flexionados e fixos (não dobre mais durante a descida)",
      "Empurre o quadril para trás mantendo barra colada nas pernas",
      "Desça até o limite da flexibilidade mantendo coluna totalmente neutra",
    ],
    commonMistakes: [
      "Arredondar as costas tentando tocar o chão",
      "Afastar a barra da linha das pernas",
    ],
    youtubeQuery: "stiff barra execucao correta posterior",
  },
  {
    id: "mesa-flexora",
    name: "Mesa / Cadeira Flexora",
    aliases: ["mesa flexora", "cadeira flexora", "flexora", "leg curl"],
    muscleGroup: "Posterior",
    equipment: "Máquina Flexora",
    cues: [
      "Quadril colado no banco durante toda a repetição",
      "Puxe com controle até contração total dos posteriores",
      "Retorne devagar em 2-3 segundos",
    ],
    commonMistakes: [
      "Levantar o quadril do banco ao flexionar",
      "Movimento rápido e curto",
    ],
    youtubeQuery: "mesa flexora execucao correta",
  },
  {
    id: "elevacao-pelvica",
    name: "Elevação Pélvica (Hip Thrust)",
    aliases: ["elevacao pelvica", "hip thrust", "gluteo barra"],
    muscleGroup: "Glúteos",
    equipment: "Barra / Máquina + Banco",
    cues: [
      "Apoie a parte inferior das escápulas no banco, queixo levemente recolhido",
      "No topo, tíbias verticais (joelhos em 90°) e contração máxima de glúteos",
      "Evite hiperestender a lombar no topo",
    ],
    commonMistakes: [
      "Pés muito perto ou muito longe do banco",
      "Forçar a lombar em vez de fazer retroversão pélvica",
    ],
    youtubeQuery: "elevacao pelvica hip thrust execucao",
  },
  {
    id: "panturrilha-em-pe",
    name: "Panturrilha em Pé na Máquina",
    aliases: ["panturrilha", "panturrilha em pe", "calf raise"],
    muscleGroup: "Panturrilha",
    equipment: "Máquina de Panturrilha / Smith",
    cues: [
      "Pause 1-2 segundos no alongamento máximo lá embaixo",
      "Suba forte na ponta dos pés e segure 1 segundo no topo",
      "Joelhos estendidos sem quicar no tendão de Aquiles",
    ],
    commonMistakes: [
      "Repetições rápidas quicando sem pausa embaixo",
      "Amplitude mínima",
    ],
    youtubeQuery: "panturrilha em pe execucao correta",
  },
  {
    id: "abdominal-infra-cabo",
    name: "Abdominal Crunch na Polia / Solo",
    aliases: ["abdominal", "abdomen polia", "crunch"],
    muscleGroup: "Core",
    equipment: "Polia Alta ou Colchonete",
    cues: [
      "Flexione a coluna enrolando as costelas em direção à pelve",
      "Expire forte no pico da contração",
      "Não puxe o pescoço ou use apenas flexão de quadril",
    ],
    commonMistakes: [
      "Sentar e levantar com o quadril rígido",
      "Puxar a nuca com as mãos",
    ],
    youtubeQuery: "abdominal crunch polia execucao",
  },
  {
    id: "prancha-isometrica",
    name: "Prancha Isométrica",
    aliases: ["prancha", "plank"],
    muscleGroup: "Core",
    equipment: "Peso Corporal",
    cues: [
      "Cotovelos alinhados sob os ombros",
      "Contraia glúteos e abdômen como se fosse levar um soco leve",
      "Mantenha linha reta da cabeça aos calcanhares (reps = segundos)",
    ],
    commonMistakes: [
      "Deixar o quadril cair arqueando a lombar",
      "Subir demais o quadril",
    ],
    youtubeQuery: "prancha abdominal isometria execucao",
  },
];

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifyId(value: string): string {
  return normalizeText(value).replace(/\s+/g, "-") || "exercicio";
}

/**
 * Finds the best matching exercise definition by exact id, name, or alias.
 * Falls back cleanly so Instinct logs with natural-language exercise names link up.
 */
export function findExerciseMatch(
  query: string,
  extraExercises: ExerciseDefinition[] = []
): ExerciseDefinition | undefined {
  const all = [...extraExercises, ...BASE_EXERCISES];
  const norm = normalizeText(query);
  if (!norm) return undefined;

  // 1. Exact ID or normalized name
  const exact = all.find(
    (ex) => ex.id === query || normalizeText(ex.name) === norm
  );
  if (exact) return exact;

  // 2. Alias match
  const aliasMatch = all.find((ex) =>
    ex.aliases?.some((a) => normalizeText(a) === norm)
  );
  if (aliasMatch) return aliasMatch;

  // 3. Partial containment (useful when Instinct writes "Supino reto" for "Supino Reto Barra")
  return all.find((ex) => {
    const nameNorm = normalizeText(ex.name);
    if (nameNorm.includes(norm) || norm.includes(nameNorm)) return true;
    return ex.aliases?.some((a) => {
      const aNorm = normalizeText(a);
      return aNorm.includes(norm) || norm.includes(aNorm);
    });
  });
}

export function inferMuscleGroup(name: string): MuscleGroup {
  const norm = normalizeText(name);
  if (/supino|crucifixo|peck|cross|flexao|peito/.test(norm)) return "Peito";
  if (/puxada|remada|barra fixa|pulldown|serrote|costas|dorsal/.test(norm)) return "Costas";
  if (/desenvolvimento|elevacao lateral|elevacao frontal|face pull|ombro|deltoide/.test(norm)) return "Ombros";
  if (/rosca|biceps|scott|martelo/.test(norm)) return "Bíceps";
  if (/triceps|frances|testa|mergulho|paralela/.test(norm)) return "Tríceps";
  if (/agachamento|leg press|extensora|hack|afundo|passada|bulgaro/.test(norm)) return "Quadríceps";
  if (/stiff|flexora|posterior|terra/.test(norm)) return "Posterior";
  if (/pelvica|hip thrust|gluteo|abdutora/.test(norm)) return "Glúteos";
  if (/panturrilha|gemeos/.test(norm)) return "Panturrilha";
  if (/abdom|prancha|core|infra|supra/.test(norm)) return "Core";
  if (/corrida|esteira|bike|bicicleta|escada|cardio|hiit/.test(norm)) return "Cardio";
  return "Outro";
}
