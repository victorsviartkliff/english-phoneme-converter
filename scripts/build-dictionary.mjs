import { mkdir, writeFile } from 'node:fs/promises';
import { dictionary } from 'cmu-pronouncing-dictionary';

const grouped = new Map();

for (const [entry, pronunciation] of Object.entries(dictionary)) {
  const match = entry.match(/^(.*?)(?:\((\d+)\))?$/);
  const word = match?.[1]?.toLowerCase();
  if (!word || !/^[a-z]+(?:'[a-z]+)*$/.test(word)) continue;

  const variant = Number(match[2] || 1);
  const pronunciations = grouped.get(word) || [];
  pronunciations[variant - 1] = pronunciation;
  grouped.set(word, pronunciations);
}

const compact = Object.fromEntries(
  [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([word, pronunciations]) => [word, pronunciations.filter(Boolean)]),
);

await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(
  new URL('../data/cmudict.json', import.meta.url),
  JSON.stringify(compact),
);
process.stdout.write(`Generated ${Object.keys(compact).length} dictionary entries.\n`);
