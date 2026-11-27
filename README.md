# English Phoneme Converter

Ferramenta web estática para converter texto em inglês em transcrições **ARPABET** ou **IPA**.

## Uso

Abra `index.html` em um servidor estático ou publique a pasta no GitHub Pages. O navegador carrega `data/cmudict.json` localmente; o texto digitado não é enviado para um servidor externo.

O mecanismo usa pronúncias norte-americanas do CMU Pronouncing Dictionary. Palavras com pronúncias alternativas exibem um seletor. Palavras que não constam no dicionário, números e nomes novos são sinalizados sem gerar uma pronúncia estimada.

## Atualizar o dicionário

```sh
npm install
npm run build:dictionary
```

O arquivo `data/cmudict.json` é gerado a partir do pacote `cmu-pronouncing-dictionary`.

## Créditos

- [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), mantido pelo Speech Group da Carnegie Mellon University.
- Distribuição do dicionário para JavaScript: [`cmu-pronouncing-dictionary`](https://github.com/words/cmu-pronouncing-dictionary), versão 3.0.0, licença ISC.

O IPA é uma conversão ampla dos símbolos ARPABET e das marcas de acento CMU. Ele representa a referência norte-americana do dicionário, não todas as pronúncias possíveis do inglês.
