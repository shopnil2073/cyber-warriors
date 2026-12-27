// Circle method. Returns rounds; each round is a list of [A, B] pairs.
export function roundRobin(ids: string[]): [string, string][][] {
  const arr: (string | null)[] = [...ids];
  if (arr.length % 2 === 1) arr.push(null);
  const n = arr.length;
  const rounds: [string, string][][] = [];
  let cur = arr.slice();
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = cur[i], b = cur[n - 1 - i];
      if (a && b) pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    cur = [cur[0], cur[n - 1], ...cur.slice(1, n - 1)];
  }
  return rounds;
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}