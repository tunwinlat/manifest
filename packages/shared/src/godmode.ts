export const GODMODE_MODES = ['classic', 'ultraplinian', 'consortium'] as const;
export type GodmodeMode = (typeof GODMODE_MODES)[number];

export interface GodmodeConfig {
  enabled: boolean;
  mode: GodmodeMode;
}

export const GODMODE_MODELS_LIMIT: Record<GodmodeMode, number> = {
  classic: 5,
  ultraplinian: 12,
  consortium: 5,
};

export const GODMODE_LABELS: Record<GodmodeMode, string> = {
  classic: 'Classic',
  ultraplinian: 'ULTRAPLINIAN',
  consortium: 'Consortium',
};

export const GODMODE_DESCRIPTIONS: Record<GodmodeMode, string> = {
  classic: 'Race up to 5 subscription models and return the first usable response.',
  ultraplinian: 'Compare up to 12 subscription models and return the highest ranked response.',
  consortium:
    'Collect up to 5 subscription responses, then synthesize them with the strongest available model.',
};
