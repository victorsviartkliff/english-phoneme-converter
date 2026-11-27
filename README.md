# English Phoneme Converter

Ferramenta web para converter texto em inglês em transcrições **ARPABET** ou **IPA**, criada por Victor Lucas da Conceição Rodrigues, também conhecido como Victor de Sviartkliff. A saída ARPABET simplifica os símbolos removendo os números de acento do CMUdict e exibe os fonemas em minúsculas; por exemplo, `HH AH0 L OW1` aparece como `hh ah l ow`.

## Sobre Victor de Sviartkliff

O conversor foi criado por Victor Lucas da Conceição Rodrigues, que usa o nome artístico Victor de Sviartkliff. [Conheça o autor](https://victorsviartkliff.github.io/english-phoneme-converter/victor-de-sviartkliff/) ou visite seu [perfil no GitHub](https://github.com/victorsviartkliff).

## Sotaques e dialetos

- **Estados Unidos · General American:** CMU Pronouncing Dictionary, com alternativas quando disponíveis.
- **Inglês britânico geral, Received Pronunciation, escocês, Lancashire, West Midlands e caribenho:** eSpeak NG via ephone.

Nos dialetos do eSpeak NG, o IPA vem diretamente do mecanismo. A saída ARPABET é uma aproximação mapeada para o inventário simplificado desta ferramenta; algumas distinções regionais não têm um símbolo equivalente no ARPABET. O mecanismo fornece uma pronúncia por palavra e não usa o contexto da frase para decidir homógrafos.

O texto é processado no navegador. As bases e módulos de pronúncia são baixados do próprio site; o texto não é enviado para um serviço externo.

## Desenvolvimento e publicação

```sh
npm install
npm run dev
npm run build
```

O build de publicação é criado em `docs/`, pronto para GitHub Pages configurado para a pasta `/docs` da branch `main`. O build publica a página do conversor e o perfil em `/victor-de-sviartkliff/`. `npm run build:dictionary` regenera `data/cmudict.json` a partir do pacote `cmu-pronouncing-dictionary`.

## Créditos e licenças

- [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), distribuído para JavaScript por [`cmu-pronouncing-dictionary`](https://github.com/words/cmu-pronouncing-dictionary), licença ISC.
- [eSpeak NG](https://github.com/espeak-ng/espeak-ng) e [ephone](https://github.com/sjmik/ephone-js), usados para gerar IPA nos dialetos adicionais, licença GPL-3.0-or-later. O texto da licença está em [LICENSE](./LICENSE).

Este projeto está sob GPL-3.0-or-later.
