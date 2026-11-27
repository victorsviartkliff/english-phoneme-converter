import createEphone, { en_all } from 'ephone';

let enginePromise;

export function getPhonemizer() {
  enginePromise ??= createEphone(en_all);
  return enginePromise;
}
