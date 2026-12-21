import type { InfoTask } from '../api/types';

export type ServiceItem = { id: number; name: string; priceInCents: number; durationMinutes: number };
export type ServiceGroup = { id: number; name: string; services: ServiceItem[] };

/** Vaste volgorde binnen "Knippen": eerst "Knippen", dan "Knippen + Baard", verder op naam. */
function compareServices(groupName: string) {
  return (a: ServiceItem, b: ServiceItem): number => {
    if (groupName === 'Knippen') {
      if (a.name === 'Knippen') return -1;
      if (b.name === 'Knippen') return 1;
      if (a.name === 'Knippen + Baard') return -1;
      if (b.name === 'Knippen + Baard') return 1;
    }
    return a.name.localeCompare(b.name);
  };
}

/** Actieve diensten met een duur, gegroepeerd per categorie op `position`. */
export function groupServices(tasks: InfoTask[]): ServiceGroup[] {
  const groups = new Map<number, { position: number; group: ServiceGroup }>();
  for (const t of tasks) {
    const category = t.category;
    if (!t.is_active || (t.duration_in_minutes ?? 0) <= 0 || category?.id === undefined || t.id === undefined) {
      continue;
    }
    let entry = groups.get(category.id);
    if (!entry) {
      entry = {
        position: category.position ?? 0,
        group: { id: category.id, name: category.name ?? '', services: [] },
      };
      groups.set(category.id, entry);
    }
    entry.group.services.push({
      id: t.id,
      name: t.name ?? '',
      priceInCents: t.price_in_cents ?? 0,
      durationMinutes: t.duration_in_minutes ?? 0,
    });
  }
  return [...groups.values()]
    .sort((a, b) => a.position - b.position)
    .map(({ group }) => ({ ...group, services: group.services.sort(compareServices(group.name)) }));
}
