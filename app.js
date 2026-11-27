import dictionaryUrl from './data/cmudict.json?url';

const textarea = document.querySelector('#source-text');
const results = document.querySelector('#results');
const resultCount = document.querySelector('#result-count');
const inputCount = document.querySelector('#input-count');
const copyButton = document.querySelector('#copy-button');
const resultNote = document.querySelector('#result-note');
const formatButtons = [...document.querySelectorAll('.format-button')];
const accentSelect = document.querySelector('#accent-select');
const accentName = document.querySelector('#accent-name');
const accentSource = document.querySelector('#accent-source');
let format = 'arpabet';
let dictionary = null;
let entries = [];
let debounce;
let renderSequence = 0;

const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const IPA = {
  AA: 'ɑ', AE: 'æ', AH: 'ʌ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', ER: 'ɚ',
  EY: 'eɪ', IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
  B: 'b', CH: 't͡ʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'd͡ʒ',
  K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ',
  T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};
const IPA_TO_ARPA = [
  ['t͡ʃ', 'CH'], ['tʃ', 'CH'], ['d͡ʒ', 'JH'], ['dʒ', 'JH'], ['eɪ', 'EY'], ['aɪ', 'AY'],
  ['aʊ', 'AW'], ['ɔɪ', 'OY'], ['oʊ', 'OW'], ['əʊ', 'OW'], ['ɪə', 'IH ER'], ['eə', 'EH ER'],
  ['ʊə', 'UH ER'], ['ɑː', 'AA'], ['ɒː', 'AO'], ['ɔː', 'AO'], ['ɜː', 'ER'], ['iː', 'IY'], ['uː', 'UW'],
  ['ɑ', 'AA'], ['a', 'AA'], ['æ', 'AE'], ['ʌ', 'AH'], ['ə', 'AH'], ['ɐ', 'AH'], ['ɚ', 'ER'], ['ɝ', 'ER'], ['ɜ', 'ER'],
  ['ɛ', 'EH'], ['e', 'EH'], ['ɪ', 'IH'], ['i', 'IY'], ['ɔ', 'AO'], ['ɒ', 'AO'], ['ʊ', 'UH'], ['ʉ', 'UW'], ['u', 'UW'], ['o', 'OW'],
  ['θ', 'TH'], ['ð', 'DH'], ['ʃ', 'SH'], ['ʒ', 'ZH'], ['ŋ', 'NG'], ['ɹ', 'R'], ['r', 'R'],
  ['j', 'Y'], ['ɡ', 'G'], ['g', 'G'], ['t', 'T'], ['d', 'D'], ['k', 'K'], ['b', 'B'], ['p', 'P'],
  ['f', 'F'], ['v', 'V'], ['s', 'S'], ['z', 'Z'], ['h', 'HH'], ['ɫ', 'L'], ['l', 'L'], ['m', 'M'], ['n', 'N'], ['w', 'W'], ['ʍ', 'W'],
];

function toIPA(pronunciation) {
  const phones = pronunciation.split(/\s+/).map((phone) => {
    const match = phone.match(/^([A-Z]+)([012]?)$/);
    if (!match) return { symbol: '', stress: '', sound: phone };
    const [, symbol, stress] = match;
    let sound = IPA[symbol] || symbol.toLowerCase();
    if (symbol === 'AH' && stress === '0') sound = 'ə';
    if (symbol === 'ER') sound = stress === '0' ? 'ɚ' : 'ɝ';
    return { symbol, stress, sound };
  });
  const stressAt = new Map();
  let previousNucleus = -1;
  for (let index = 0; index < phones.length; index += 1) {
    const phone = phones[index];
    if (!VOWELS.has(phone.symbol)) continue;
    if (phone.stress === '1' || phone.stress === '2') {
      const onsetStart = previousNucleus < 0 ? 0 : findOnsetStart(phones, previousNucleus + 1, index);
      stressAt.set(onsetStart, phone.stress === '1' ? 'ˈ' : 'ˌ');
    }
    previousNucleus = index;
  }
  return phones.map((phone, index) => `${stressAt.get(index) || ''}${phone.sound}`).join('');
}

function findOnsetStart(phones, clusterStart, nucleusIndex) {
  const cluster = phones.slice(clusterStart, nucleusIndex).map((phone) => phone.sound);
  if (!cluster.length) return nucleusIndex;
  const legalOnsets = new Set([
    'p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h', 't͡ʃ', 'd͡ʒ',
    'm', 'n', 'l', 'ɹ', 'w', 'j', 'st', 'sp', 'sk', 'sm', 'sn', 'sl', 'sw', 'θɹ', 'ʃɹ', 'pl', 'bl',
    'kl', 'ɡl', 'fl', 'pr', 'bɹ', 'tɹ', 'dɹ', 'kɹ', 'pɹ', 'ɡɹ', 'fɹ', 'tw', 'dw', 'kw', 'ɡw',
    'spl', 'spɹ', 'stɹ', 'skɹ', 'skw',
  ]);
  for (let start = Math.max(0, cluster.length - 3); start < cluster.length; start += 1) {
    if (legalOnsets.has(cluster.slice(start).join(''))) return clusterStart + start;
  }
  return nucleusIndex - 1;
}

function toSimpleARPAbet(pronunciation) {
  return pronunciation.replace(/([A-Z]+)[012]\b/g, '$1').toLocaleLowerCase('en');
}

function ipaToSimpleARPAbet(ipa) {
  let source = ipa.normalize('NFC').replace(/[ˈˌːˑ.̩͡]/gu, '').replace(/[!?;,:'"()[\]{}]/gu, '').toLocaleLowerCase('en');
  let output = '';
  while (source) {
    const match = IPA_TO_ARPA.find(([symbol]) => source.startsWith(symbol));
    if (!match) return null;
    output += `${output ? ' ' : ''}${match[1]}`;
    source = source.slice(match[0].length);
  }
  return output.toLocaleLowerCase('en');
}

function selectedAccent() {
  return accentSelect.value;
}

function wordPronunciations(token) {
  const normalized = token.toLocaleLowerCase('en-US').replace(/[’‘]/g, "'");
  return dictionary[normalized] || null;
}

function outputFor(entry) {
  if (entry.pronunciations) {
    const chosen = entry.pronunciations[entry.selected];
    return format === 'ipa' ? `/${toIPA(chosen)}/` : toSimpleARPAbet(chosen);
  }
  return format === 'ipa'
    ? (entry.ipa ? `/${entry.ipa}/` : '')
    : (entry.arpabet || '');
}

function copyOutputFor(entry) {
  if (format !== 'ipa') return outputFor(entry);
  if (entry.pronunciations) return toIPA(entry.pronunciations[entry.selected]);
  return entry.ipa || '';
}

function updateCount() {
  inputCount.textContent = `${textarea.value.length.toLocaleString('pt-BR')} / 2.000`;
}

function setLoading(message) {
  resultCount.textContent = message;
  resultNote.textContent = 'Aguarde um instante para ver as pronúncias.';
  copyButton.disabled = true;
}

async function render() {
  updateCount();
  const sequence = ++renderSequence;
  const text = textarea.value;
  const words = [...text.matchAll(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|\p{N}+/gu)];
  if (!text.trim() || words.length === 0) {
    entries = [];
    results.innerHTML = '<div class="empty-state"><span class="empty-glyph" aria-hidden="true">/ə/</span><p>As transcrições aparecem aqui.</p><span>Digite no campo ao lado para começar.</span></div>';
    resultCount.textContent = 'Aguardando texto';
    resultNote.textContent = format === 'arpabet' ? 'ARPABET simples: símbolos sem números de acento.' : 'IPA com acento principal e secundário.';
    copyButton.disabled = true;
    return;
  }

  const accent = selectedAccent();
  const previousEntries = entries;
  try {
    if (accent === 'en-US') {
      if (!dictionary) {
        if (document.documentElement.dataset.dictionary === 'error') throw new Error('Dicionário indisponível');
        setLoading('Carregando dicionário');
        return;
      }
      entries = words.map(([token], index) => {
        const pronunciations = wordPronunciations(token);
        const previous = previousEntries[index];
        const selected = previous?.token.toLocaleLowerCase('en-US') === token.toLocaleLowerCase('en-US') ? previous.selected : 0;
        return { token, pronunciations, selected: Math.min(selected || 0, (pronunciations?.length || 1) - 1) };
      });
    } else {
      setLoading('Carregando pronúncia');
      const { getPhonemizer } = await import('./phonemizer.js');
      const engine = await getPhonemizer();
      engine.setVoice(accent);
      if (sequence !== renderSequence || accent !== selectedAccent()) return;
      entries = words.map(([token]) => {
        const ipa = engine.textToIpa(token).replace(/[!?;,]+$/u, '').trim();
        return { token, pronunciations: null, selected: 0, ipa, arpabet: ipaToSimpleARPAbet(ipa) };
      });
    }
  } catch (error) {
    if (sequence !== renderSequence) return;
    entries = [];
    results.innerHTML = '<div class="empty-state"><span class="empty-glyph" aria-hidden="true">!</span><p>Não foi possível carregar a pronúncia.</p><span>Recarregue a página para tentar novamente.</span></div>';
    resultCount.textContent = 'Pronúncia indisponível';
    resultNote.textContent = 'O motor de pronúncia não conseguiu iniciar.';
    copyButton.disabled = true;
    console.error('Unable to render pronunciation:', error);
    return;
  }
  if (sequence !== renderSequence) return;

  const known = entries.filter((entry) => entry.pronunciations || entry.ipa).length;
  const unknown = entries.length - known;
  resultCount.textContent = `${known} de ${entries.length} palavras encontradas`;
  const unmapped = entries.filter((entry) => entry.ipa && !entry.arpabet).length;
  resultNote.textContent = format === 'arpabet'
    ? (unmapped ? `${unmapped} pronúncia(s) não puderam ser representadas em ARPABET.` : 'ARPABET simplificado; nos dialetos, conversão aproximada do IPA.')
    : (unknown ? `${unknown} ${unknown === 1 ? 'palavra sem pronúncia' : 'palavras sem pronúncia'}.` : 'IPA com acento e detalhes do dialeto selecionado.');
  copyButton.disabled = known === 0;
  accentName.textContent = accentSelect.selectedOptions[0].dataset.label;
  accentSource.textContent = accent === 'en-US' ? 'CMUdict' : 'eSpeak NG';

  results.replaceChildren();
  for (const entry of entries) {
    const row = document.createElement('article');
    row.className = `word-row${entry.pronunciations || entry.ipa ? '' : ' is-unknown'}`;
    const word = document.createElement('span');
    word.className = 'word-label';
    word.textContent = entry.token;
    row.append(word);

    if (!entry.pronunciations && !entry.ipa) {
      const missing = document.createElement('span');
      missing.className = 'unknown-label';
      missing.textContent = accent === 'en-US' ? 'Sem entrada no CMUdict' : 'Sem pronúncia';
      row.append(missing);
      results.append(row);
      continue;
    }

    const pronunciation = document.createElement('span');
    pronunciation.className = 'phoneme-value';
    pronunciation.lang = format === 'ipa' ? 'en-fonipa' : 'en';
    pronunciation.textContent = outputFor(entry) || 'ARPABET indisponível';
    row.append(pronunciation);

    if (entry.pronunciations?.length > 1) {
      const select = document.createElement('select');
      select.className = 'variant-select';
      select.setAttribute('aria-label', `Pronúncia alternativa para ${entry.token}`);
      entry.pronunciations.forEach((item, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = `Variante ${index + 1}`;
        select.append(option);
      });
      select.value = String(entry.selected);
      select.addEventListener('change', () => {
        entry.selected = Number(select.value);
        pronunciation.textContent = outputFor(entry);
      });
      row.append(select);
    }
    results.append(row);
  }
}

async function loadDictionary() {
  const response = await fetch(dictionaryUrl);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  dictionary = await response.json();
  document.documentElement.dataset.dictionary = 'ready';
  render();
}

textarea.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(render, 90);
});

accentSelect.addEventListener('change', () => {
  accentName.textContent = accentSelect.selectedOptions[0].dataset.label;
  accentSource.textContent = accentSelect.value === 'en-US' ? 'CMUdict' : 'eSpeak NG';
  render();
});

for (const button of document.querySelectorAll('[data-example]')) {
  button.addEventListener('click', () => {
    textarea.value = button.dataset.example;
    render();
    textarea.focus();
  });
}

for (const button of formatButtons) {
  button.addEventListener('click', () => {
    format = button.dataset.format;
    for (const option of formatButtons) {
      const active = option === button;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-pressed', String(active));
    }
    render();
  });
}

copyButton.addEventListener('click', async () => {
  const output = entries.map((entry) => copyOutputFor(entry) || `[${entry.token}]`).join('  |  ');
  try {
    await navigator.clipboard.writeText(output);
    copyButton.classList.add('is-copied');
    copyButton.querySelector('span').textContent = 'Copiado';
    setTimeout(() => {
      copyButton.classList.remove('is-copied');
      copyButton.querySelector('span').textContent = 'Copiar';
    }, 1600);
  } catch {
    const helper = document.createElement('textarea');
    helper.value = output;
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.append(helper);
    helper.select();
    document.execCommand('copy');
    helper.remove();
  }
});

document.documentElement.dataset.dictionary = 'loading';
loadDictionary().catch((error) => {
  document.documentElement.dataset.dictionary = 'error';
  if (selectedAccent() === 'en-US') {
    resultCount.textContent = 'Dicionário indisponível';
    resultNote.textContent = 'Recarregue a página para tentar novamente.';
  }
  console.error('Unable to load local pronunciation dictionary:', error);
});
