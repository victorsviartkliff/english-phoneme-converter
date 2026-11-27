const textarea = document.querySelector('#source-text');
const results = document.querySelector('#results');
const resultCount = document.querySelector('#result-count');
const inputCount = document.querySelector('#input-count');
const copyButton = document.querySelector('#copy-button');
const resultNote = document.querySelector('#result-note');
const formatButtons = [...document.querySelectorAll('.format-button')];
let format = 'arpabet';
let dictionary = null;
let entries = [];
let debounce;

const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW']);
const IPA = {
  AA: 'ɑ', AE: 'æ', AH: 'ʌ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', ER: 'ɚ',
  EY: 'eɪ', IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
  B: 'b', CH: 't͡ʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'd͡ʒ',
  K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'ɹ', S: 's', SH: 'ʃ',
  T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};

function toIPA(pronunciation) {
  const phones = pronunciation.split(/\s+/).map((phone) => {
    const match = phone.match(/^([A-Z]+)([012]?)$/);
    if (!match) return phone;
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
      const onsetStart = previousNucleus < 0
        ? 0
        : findOnsetStart(phones, previousNucleus + 1, index);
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
    'p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h',
    't͡ʃ', 'd͡ʒ', 'm', 'n', 'l', 'ɹ', 'w', 'j', 'st', 'sp', 'sk', 'sm', 'sn', 'sl',
    'sw', 'θɹ', 'ʃɹ', 'pl', 'bl', 'kl', 'ɡl', 'fl', 'pr', 'bɹ', 'tɹ', 'dɹ', 'kɹ',
    'pɹ', 'ɡɹ', 'fɹ', 'tw', 'dw', 'kw', 'ɡw', 'spl', 'spɹ', 'stɹ', 'skɹ', 'skw',
  ]);
  for (let start = Math.max(0, cluster.length - 3); start < cluster.length; start += 1) {
    const onset = cluster.slice(start).join('');
    if (legalOnsets.has(onset)) return clusterStart + start;
  }
  return nucleusIndex - 1;
}

function toSimpleARPAbet(pronunciation) {
  return pronunciation.replace(/([A-Z]+)[012]\b/g, '$1');
}

function wordPronunciations(token) {
  const normalized = token.toLocaleLowerCase('en-US').replace(/[’‘]/g, "'");
  return dictionary[normalized] || null;
}

function phonetic(pronunciation) {
  if (format === 'ipa') return `/${toIPA(pronunciation)}/`;
  return toSimpleARPAbet(pronunciation);
}

function updateCount() {
  inputCount.textContent = `${textarea.value.length.toLocaleString('pt-BR')} / 2.000`;
}

function render() {
  updateCount();
  const text = textarea.value;
  const words = [...text.matchAll(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|\p{N}+/gu)];
  if (!text.trim() || words.length === 0) {
    entries = [];
    results.innerHTML = '<div class="empty-state"><span class="empty-glyph" aria-hidden="true">/ə/</span><p>As transcrições aparecem aqui.</p><span>Digite no campo ao lado para começar.</span></div>';
    resultCount.textContent = 'Aguardando texto';
    resultNote.textContent = format === 'arpabet' ? 'ARPABET simples: símbolos sem números de acento.' : 'IPA amplo com acento principal e secundário.';
    copyButton.disabled = true;
    return;
  }

  if (!dictionary) {
    resultCount.textContent = document.documentElement.dataset.dictionary === 'error'
      ? 'Dicionário indisponível'
      : 'Carregando dicionário';
    resultNote.textContent = document.documentElement.dataset.dictionary === 'error'
      ? 'Recarregue a página para tentar novamente.'
      : 'Aguarde um instante para ver as pronúncias.';
    copyButton.disabled = true;
    return;
  }

  const previousEntries = entries;
  entries = words.map(([token], index) => {
    const pronunciations = wordPronunciations(token);
    const previous = previousEntries[index];
    const selected = previous?.token.toLocaleLowerCase('en-US') === token.toLocaleLowerCase('en-US')
      ? previous.selected
      : 0;
    return { token, pronunciations, selected: Math.min(selected, (pronunciations?.length || 1) - 1) };
  });
  const known = entries.filter((entry) => entry.pronunciations).length;
  const unknown = entries.length - known;
  resultCount.textContent = `${known} de ${entries.length} palavras encontradas`;
  resultNote.textContent = unknown
    ? `${unknown} ${unknown === 1 ? 'palavra não encontrada' : 'palavras não encontradas'}; mantidas como texto.`
    : format === 'arpabet' ? 'ARPABET simples: símbolos sem números de acento.' : 'IPA amplo com acento principal e secundário.';
  copyButton.disabled = known === 0;

  results.replaceChildren();
  for (const entry of entries) {
    const row = document.createElement('article');
    row.className = `word-row${entry.pronunciations ? '' : ' is-unknown'}`;
    const word = document.createElement('span');
    word.className = 'word-label';
    word.textContent = entry.token;
    row.append(word);

    if (!entry.pronunciations) {
      const unknown = document.createElement('span');
      unknown.className = 'unknown-label';
      unknown.textContent = 'Sem entrada no CMUdict';
      row.append(unknown);
      results.append(row);
      continue;
    }

    const pronunciation = document.createElement('span');
    pronunciation.className = 'phoneme-value';
    pronunciation.lang = format === 'ipa' ? 'en-fonipa' : 'en';
    pronunciation.textContent = phonetic(entry.pronunciations[0]);
    row.append(pronunciation);

    if (entry.pronunciations.length > 1) {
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
        pronunciation.textContent = phonetic(entry.pronunciations[entry.selected]);
      });
      row.append(select);
    }
    results.append(row);
  }
}

async function loadDictionary() {
  const response = await fetch('data/cmudict.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  dictionary = await response.json();
  document.documentElement.dataset.dictionary = 'ready';
  render();
}

textarea.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(render, 90);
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
  const output = entries.map((entry) => {
    if (!entry.pronunciations) return `[${entry.token}]`;
    return format === 'ipa'
      ? toIPA(entry.pronunciations[entry.selected])
      : toSimpleARPAbet(entry.pronunciations[entry.selected]);
  }).join('  |  ');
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
  resultCount.textContent = 'Dicionário indisponível';
  resultNote.textContent = 'Recarregue a página para tentar novamente.';
  console.error('Unable to load local pronunciation dictionary:', error);
});
