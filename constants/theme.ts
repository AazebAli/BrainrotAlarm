// constants/theme.ts — Stripe-inspired design tokens
export const Colors = {
  // Backgrounds — deep layered like Stripe dashboard
  bg:              '#0A0A0F',
  surface:         '#111118',
  surfaceElevated: '#18181F',
  surfaceHover:    '#1E1E28',

  // Borders — very subtle, like Stripe's card edges
  border:          '#1F1F2E',
  borderStrong:    '#2A2A3D',
  borderFocus:     '#635BFF',

  // Stripe's signature purple-to-blue gradient brand
  primary:         '#635BFF',   // Stripe purple
  primaryHover:    '#4F46E5',
  primaryGlow:     '#635BFF28',

  accent:          '#00D4FF',   // Electric cyan
  accentGlow:      '#00D4FF20',

  success:         '#00C896',
  successGlow:     '#00C89620',
  danger:          '#FF4D6A',
  dangerGlow:      '#FF4D6A20',
  warning:         '#FFB547',
  warningGlow:     '#FFB54720',

  textPrimary:     '#F0F0FF',
  textSecondary:   '#8B8BA7',
  textMuted:       '#3D3D55',
  textInverse:     '#0A0A0F',

  // Difficulty
  easy:     '#00C896',
  mid:      '#FFB547',
  unhinged: '#FF4D6A',

  // Gradient stops (used in JSX as string refs)
  gradStart: '#635BFF',
  gradEnd:   '#00D4FF',
} as const;

export const Typography = {
  xs:   11,
  sm:   13,
  base: 15,
  md:   17,
  lg:   20,
  xl:   24,
  '2xl': 30,
  '3xl': 38,
  '4xl': 52,
} as const;

export const Spacing = {
  xs:   4,
  sm:   8,
  md:   12,
  base: 16,
  lg:   24,
  xl:   32,
  '2xl': 48,
  '3xl': 64,
} as const;

export const Radius = {
  sm:   6,
  md:   10,
  lg:   14,
  xl:   20,
  '2xl': 28,
  full: 9999,
} as const;

export const categoryMeta = {
  brainrot:   { icon: '🧠', label: 'Brainrot',        color: '#FF4D6A', desc: 'NPC / meme / sigma moments' },
  math:       { icon: '🔢', label: 'Hard Math',       color: '#635BFF', desc: 'Calculus, proofs, equations' },
  tongue:     { icon: '👅', label: 'Tongue Twisters',  color: '#AA00FF', desc: 'Say it three times fast' },
  riddles:    { icon: '💀', label: 'Cursed Riddles',   color: '#00D4FF', desc: 'Nothing makes sense' },
  geography:  { icon: '🌍', label: 'Geography',       color: '#00C896', desc: 'Where is Burkina Faso?' },
  popculture: { icon: '🎭', label: 'Pop Culture',     color: '#FFB547', desc: 'Movies, music, moments' },
} as const;

export type Category = keyof typeof categoryMeta;
export type Difficulty = 'easy' | 'mid' | 'unhinged';