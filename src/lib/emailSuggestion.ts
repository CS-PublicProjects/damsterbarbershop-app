/**
 * "Bedoel je jan@gmail.com?" bij een typfout in het domein van een e-mailadres.
 *
 * In het klantenbestand stonden tientallen adressen als jan@gmail.con en jan@hotnail.com: de
 * klant kreeg dan geen bevestiging en geen herinnering. Dit is alleen een suggestie; de klant
 * kiest zelf of hij hem overneemt.
 */

/** Veelgebruikte domeinen waar we naartoe verbeteren, op volgorde van hoe vaak ze voorkomen. */
const TARGETS = [
  'gmail.com', 'hotmail.com', 'hotmail.nl', 'outlook.com', 'live.nl', 'icloud.com', 'yahoo.com',
  'ziggo.nl', 'home.nl', 'kpnmail.nl', 'live.com', 'msn.com', 'hetnet.nl', 'planet.nl', 'kpnplanet.nl',
];

/** Bestaande domeinen die op een van de TARGETS lijken; daar nooit een suggestie bij. */
const KNOWN = new Set([
  ...TARGETS,
  'mail.com', 'gmx.de', 'gmx.net', 'gmx.com', 'web.de', 't-online.de', 'aol.com', 'me.com', 'mac.com',
  'proton.me', 'protonmail.com', 'pm.me', 'yahoo.nl', 'yahoo.co.uk', 'yahoo.de', 'yahoo.fr',
  'hotmail.be', 'hotmail.de', 'hotmail.fr', 'hotmail.co.uk', 'live.be', 'live.de', 'live.co.uk', 'live.fr',
  'outlook.be', 'outlook.de', 'outlook.fr', 'xs4all.nl', 'telfort.nl', 'online.nl', 'casema.nl',
  'chello.nl', 'zeelandnet.nl', 'upcmail.nl', 'quicknet.nl', 'tele2.nl', 'solcon.nl', 'mail.ru',
  'ukr.net', 'o2.pl', 'wp.pl', 'onet.pl', 'interia.eu', 'googlemail.com',
]);

/** Domein zonder extensie ("jan@gmail") of een bekende fout die te ver van het doel ligt. */
const DIRECT: Record<string, string> = {
  gmail: 'gmail.com',
  hotmail: 'hotmail.com',
  outlook: 'outlook.com',
  icloud: 'icloud.com',
  yahoo: 'yahoo.com',
  ziggo: 'ziggo.nl',
  'gmail.nl': 'gmail.com',
};

/** Extensies die bijna altijd een tikfout zijn, ook bij een eigen domein (bedrijf.con). */
const TLD_FIX: Record<string, string> = {
  con: 'com', cpm: 'com', vom: 'com', xom: 'com', clm: 'com', ocm: 'com', cmo: 'com', coom: 'com',
  comf: 'com', comp: 'com', nll: 'nl',
};

export function suggestEmail(input: string): string | null {
  const value = input.trim();
  const at = value.lastIndexOf('@');
  if (at <= 0) return null;

  const local = value.slice(0, at);
  const domain = value.slice(at + 1).toLowerCase().replace(/\s+/g, '');
  if (domain.length < 3 || KNOWN.has(domain)) return null;

  const direct = DIRECT[domain];
  if (direct) return `${local}@${direct}`;
  if (!domain.includes('.')) return null; // nog aan het typen

  const closest = closestTarget(domain);
  if (closest) return `${local}@${closest}`;

  const dot = domain.lastIndexOf('.');
  const tldFix = TLD_FIX[domain.slice(dot + 1)];
  if (tldFix && dot > 0) return `${local}@${domain.slice(0, dot + 1)}${tldFix}`;

  return null;
}

/** Het dichtstbijzijnde bekende domein: 1 tikfout, of 2 bij een lang domein (gma.com → gmail.com). */
function closestTarget(domain: string): string | null {
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const target of TARGETS) {
    const distance = editDistance(domain, target);
    if (distance < bestDistance) {
      best = target;
      bestDistance = distance;
    }
  }
  if (best === null) return null;
  if (bestDistance === 1) return best;
  if (bestDistance === 2 && best.length >= 9 && domain.length >= 6) return best;
  return null;
}

/** Damerau-Levenshtein (optimal string alignment): verwisselde letters tellen als één fout. */
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}
