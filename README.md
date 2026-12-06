# Olation

**My first web project, revisited.** I wanted to translate a sentence and look up an unfamiliar English word without switching between websites. Olation brings those two tasks together in a small HTML, CSS and JavaScript app.

## Try it

Open `index.html` in a modern browser and select **Try a local example**. You can swap English and Arabic, hear the phrase using an installed voice, and explore the entry for *bridge* without making a translation request.

For a local HTTP server, run the following from the project directory, then open [127.0.0.1:4181](http://127.0.0.1:4181).

```sh
python -m http.server 4181 --bind 127.0.0.1
```

| Feature | How it works |
| --- | --- |
| Translator | Choose the source and target languages, translate a phrase and swap directions. |
| English dictionary | Look up a definition, part of speech, phonetics, example and available synonyms. Select a synonym for another lookup. |
| Listening and copying | Use the browser's speech and clipboard APIs. Available voices and permissions depend on the device. |

## From the first version to this edition

The original project had separate translator and dictionary pages. I learned to handle DOM events, fetch JSON and connect browser controls to web APIs. This revisited edition combines the tools, adds a local example and handles missing dictionary fields, network errors and outdated responses. Provider text is rendered as text, never as HTML.

[MyMemory](https://mymemory.translated.net/) receives text submitted for online translation. [Free Dictionary API](https://dictionaryapi.dev/) receives English lookup terms. Avoid sensitive text. Availability, supported language pairs and usage limits depend on the providers.

## Tests

With Node.js 24, run `node --test app.test.js`. These tests use simulated responses for translation and dictionary lookups. No API key or package installation is needed.
