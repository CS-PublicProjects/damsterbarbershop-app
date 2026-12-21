export const qk = {
  config: ['config'] as const,
  me: ['me'] as const,
  appointments: ['appointments'] as const,
  loyalty: ['loyalty'] as const,
  offers: ['offers'] as const,
  messages: ['messages'] as const,
  employees: ['info', 'employees'] as const,
  tasks: (e: number | null) => ['info', 'tasks', e] as const,
  dates: (t: number[], e: number | null) => ['info', 'dates', t, e] as const,
  slots: (t: number[], e: number | null, d: string) => ['info', 'slots', t, e, d] as const,
};
