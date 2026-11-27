// Todas as constantes de jogo ficam aqui para facilitar o balanceamento.

export const CONFIG = {
  STORAGE_KEY: 'dede:v1',
  LEGACY_STORAGE_KEY: 'capi:v1', // nome antigo do app; lido só se não houver o novo
  SCHEMA_VERSION: 1,

  HEARTS_MAX: 5,
  HEART_REGEN_MS: 15 * 60 * 1000,

  DAILY_GOALS: [
    { xp: 10, label: 'Casual', desc: '1 lição por dia' },
    { xp: 20, label: 'Regular', desc: '2 lições por dia' },
    { xp: 30, label: 'Sério', desc: '3 lições por dia' },
    { xp: 50, label: 'Intenso', desc: '5 lições por dia' },
  ],
  DEFAULT_GOAL: 20,

  XP: { lesson: 10, review: 20, practice: 5, perfectBonus: 5 },

  COINS: { start: 50, lesson: 10, review: 30, practice: 0, chestMin: 40, chestMax: 80 },

  PRICES: { heartRefill: 50, streakFreeze: 100 },
  MAX_FREEZES: 2,

  SIZES: { lesson: 10, review: 15, practice: 10 },

  MONTHLY_TARGET: 20,
  MAX_MISTAKES: 100,

  AVATARS: ['🦊', '🐼', '🐨', '🐸', '🐯', '🐙', '🦁', '🐧'],
};
