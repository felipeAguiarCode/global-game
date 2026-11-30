// Convite periódico para continuar no English 4 Tech (puro, testável no Node).
// Aparece depois de algumas atividades, sem virar spam: primeira vez após a
// 2ª atividade, depois a cada 3, com intervalo mínimo e limite por dia.
// Marcos (unidade concluída, streak, recorde) furam a contagem de atividades.

export const PROMO_URL = 'https://web.dio.me/english-4-tech';

export const PROMO_RULES = {
  firstAfter: 2, // atividades até o primeiro convite
  everyN: 3, // atividades entre convites
  cooldownMs: 6 * 60 * 1000, // intervalo mínimo entre convites
  maxPerDay: 4,
};

/**
 * Variações. triggers: atividades em que a variação faz mais sentido
 * (vazio = serve para qualquer uma). {name} e {streak} são preenchidos.
 */
export const PROMO_VARIANTS = [
  { id: 'level-up', triggers: [], scene: 'promoCode', title: 'Bora subir de nível?', text: 'O que você praticou aqui é só o começo. No English 4 Tech você aprende o inglês de verdade para entrevistas, dailies e code reviews.', cta: 'Continuar no English 4 Tech' },
  { id: 'habit', triggers: [], scene: 'promoHabit', title: 'Um pouquinho por dia muda tudo', text: 'Consistência vence talento. Continue sua trilha no English 4 Tech e transforme esse hábito em fluência.', cta: 'Quero continuar' },
  { id: 'career', triggers: [], scene: 'promoCareer', title: 'Seu próximo emprego pode ser em inglês', text: 'Vagas internacionais pedem inglês técnico. O English 4 Tech te prepara para essa conversa.', cta: 'Me preparar agora' },
  { id: 'adventure', triggers: [], scene: 'promoAdventure', title: 'A aventura continua!', text: 'Você explorou o básico por aqui. A próxima fase da sua jornada está no English 4 Tech.', cta: 'Explorar o English 4 Tech' },
  { id: 'unlock', triggers: [], scene: 'promoUnlock', title: 'Desbloqueie o próximo nível', text: 'Você já tem a chave: prática. Agora use no English 4 Tech, com conteúdo feito para devs.', cta: 'Desbloquear agora' },
  { id: 'meetings', triggers: [], scene: 'promoMeetings', title: 'Chega de travar nas reuniões', text: 'Fale com confiança nas calls do time. O English 4 Tech te ajuda a destravar o inglês do dia a dia.', cta: 'Destravar meu inglês' },
  { id: 'global', triggers: [], scene: 'promoGlobal', title: 'O mundo fala inglês. E você?', text: 'Dê o próximo passo rumo a times globais com o English 4 Tech, do DIO Global.', cta: 'Dar o próximo passo' },
  { id: 'lesson', triggers: ['lesson'], scene: 'promoProud', title: 'Lição concluída, {name}!', text: 'Aproveite o embalo e continue no English 4 Tech. O seu eu do futuro agradece.', cta: 'Aproveitar o embalo' },
  { id: 'practice', triggers: ['practice'], scene: 'promoStudy', title: 'Revisão feita, cérebro afiado!', text: 'Continue praticando com aulas guiadas e trilhas completas no English 4 Tech.', cta: 'Continuar praticando' },
  { id: 'review', triggers: ['review'], scene: 'promoParty', title: 'Unidade concluída!', text: 'Você fechou mais uma unidade. Hora de ir além com as trilhas do English 4 Tech.', cta: 'Ir além' },
  { id: 'streak', triggers: ['streak'], scene: 'promoStreak', title: '{streak} dias seguidos! 🔥', text: 'Quem mantém o streak chega longe. Leve essa constância para o English 4 Tech.', cta: 'Manter o ritmo lá também' },
  { id: 'rush', triggers: ['rush'], scene: 'promoRush', title: 'Que dedos rápidos!', text: 'Se você digita assim em inglês, imagina falando! Continue evoluindo no English 4 Tech.', cta: 'Quero evoluir' },
  { id: 'bughunt', triggers: ['bughunt'], scene: 'promoBug', title: 'Olho de code reviewer!', text: 'Achar bug no inglês é o primeiro passo. No English 4 Tech você aprende a escrever e falar sem bugs.', cta: 'Quero um inglês sem bugs' },
  { id: 'gift', triggers: ['chest'], scene: 'promoGift', title: 'Presente pra você: mais inglês!', text: 'Tem muito conteúdo de inglês para tech te esperando na DIO. Bora abrir esse presente?', cta: 'Abrir o English 4 Tech' },
  { id: 'interview', triggers: ['lesson', 'review'], scene: 'promoCareer', title: 'Treine para a entrevista em inglês', text: '"Tell me about yourself" não precisa dar frio na barriga. Pratique com o English 4 Tech.', cta: 'Treinar agora' },
];

export function createPromoState() {
  return { lastAt: 0, sinceLast: 0, count: 0, day: null, todayCount: 0, lastId: null, clicks: 0 };
}

/** Deve mostrar o convite nesta atividade? (já contando a atividade atual) */
export function shouldShowPromo(p, { now, today, special = false }, rules = PROMO_RULES) {
  const s = { ...createPromoState(), ...p };
  const todayCount = s.day === today ? s.todayCount : 0;
  if (todayCount >= rules.maxPerDay) return false;
  if (s.lastAt && now - s.lastAt < rules.cooldownMs) return false;
  if (special) return true;
  const since = s.sinceLast + 1;
  return since >= (s.count ? rules.everyN : rules.firstAfter);
}

/** Conta uma atividade sem convite. */
export function recordActivity(p) {
  const s = { ...createPromoState(), ...p };
  return { ...s, sinceLast: s.sinceLast + 1 };
}

/** Registra que o convite `id` foi mostrado. */
export function recordShown(p, { now, today, id }) {
  const s = { ...createPromoState(), ...p };
  return {
    ...s,
    lastAt: now,
    sinceLast: 0,
    count: s.count + 1,
    day: today,
    todayCount: (s.day === today ? s.todayCount : 0) + 1,
    lastId: id,
  };
}

/** Escolhe uma variação: prefere as do momento (60%), nunca repete a última. */
export function pickPromo(trigger, lastId, rng = Math.random) {
  const pool = PROMO_VARIANTS.filter((v) => v.id !== lastId);
  const contextual = pool.filter((v) => v.triggers.includes(trigger));
  const generic = pool.filter((v) => !v.triggers.length);
  const list = contextual.length && rng() < 0.6 ? contextual : generic.length ? generic : pool;
  return list[Math.floor(rng() * list.length)];
}

/** Preenche {name} e {streak}. */
export function fillPromo(text, ctx = {}) {
  return text.replace('{name}', ctx.name ?? 'dev').replace('{streak}', String(ctx.streak ?? ''));
}
