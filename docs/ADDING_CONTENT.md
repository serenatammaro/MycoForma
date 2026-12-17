# Adding and editing content

All identification content is JSON data. The UI never needs to change to add
questions, groups, terms or images.

Always finish with:

```bash
npm run validate-data && npm test
```

## The diagram key

`data/draft/diagrammi-p34-35.draft.json` is **generated**: edit
`scripts/build-draft-key.mjs`, then run `node scripts/build-draft-key.mjs`.
`tests/transcription.test.ts` pins every path to the names in the diagrams;
update it on purpose when the reviewer changes the content.

## Dataset file

```jsonc
{
  "schemaVersion": 1,
  "id": "my-key",            // stable id, stored in user sessions/history
  "version": "1.2.0",        // DATASET version (semver), independent from the app version
  "title": { "it": "…" },
  "status": "draft",         // synthetic | draft | under_review | validated
  "root": "first-question-id",
  "nodes": [ … ],
  "groups": [ … ],
  "images": [ … ],
  "sources": [ { "document": "…", "page": 34 } ],
  "review": {                // required for production
    "reviewer": "…", "qualification": "…", "date": "YYYY-MM-DD",
    "rightsVerified": true
  }
}
```

Bump `version` whenever nodes/options change: stored unfinished sessions from an
older version are discarded instead of being replayed on a changed tree.

Register a new file in `services/datasets.ts` (`ALL_DATASETS`). Validated
datasets go in `data/validated/` (checked in production mode by the script).

## Questions

```jsonc
{
  "kind": "question",
  "id": "a-carne",                        // unique
  "type": "binary",                       // binary = exactly 2 options; multiple = 2+
  "question": { "it": "Com'è la carne del fungo?" },
  "help": { "it": "short explanation" },  // optional
  "howToObserve": { "it": "…" },          // shown after "Non so"
  "glossary": ["carne-gessosa"],          // optional, ids from data/glossary.json
  "images": ["img-id"],                   // optional, ids from "images"
  "source": { "document": "…", "page": 34, "locator": "box 2" },
  "status": "draft",
  "reviewNotes": ["anything the reviewer must check"],
  "options": [
    { "id": "gessosa", "label": { "it": "Carne gessosa" },
      "characteristic": { "it": "Carne gessosa" },   // phrase in summaries/history
      "next": "a-gessosa-lattice" }                  // question OR result id
  ]
}
```

* Do **not** add a "Non so" option: the engine offers it on every question and
  reserves the option id `unknown`.
* **Shared nodes**: several options (from any question) may point to the same
  `next`. Cycles are rejected.

## Results and groups

```jsonc
{ "kind": "result", "id": "r-1", "groups": ["g-1", "g-2"], "status": "draft",
  "note": { "it": "optional" } }
```

```jsonc
{ "id": "g-1", "name": "Name exactly as in the source", "rank": "genus",
  "qualifier": "s.l.", "status": "draft" }
```

Per-box spelling (as printed in the source) goes in `annotations`:
`"annotations": { "lepista": { "suffix": "p.p." }, "tubaria": { "parenthesized": true } }`.

Several results/paths may reference the same group. If the source continues but
is not transcribed yet, use `"groups": [], "pendingTranscription": true`: users
get an inconclusive result, and production validation fails.

Never invent species-level rules; keep names and qualifications as in the source
and put doubts in `reviewNotes`.

## Glossary

Add an entry to `data/glossary.json` (`id`, `term`, `definition`, optional
`related`, `images`, `status`). Reference it from questions/options via
`glossary`.

## Translations

* UI strings: `locales/it.ts` is the reference; add keys to `locales/en.ts`
  (missing keys fall back to Italian). Enable a locale in
  `locales/index.ts → ENABLED_LOCALES`.
* Data text: every text field is `{ "it": "…", "en": "…" }`; missing locales fall
  back to Italian.
* The safety disclaimer must be translated and reviewed before enabling a new
  language.

## Images (optional)

1. Check the licence and get scientific approval. No scraped or copyrighted images.
2. Put the file in `assets/images/` and register it in `services/imageAssets.ts`:
   `'amanita-volva-01': require('../assets/images/amanita-volva-01.webp')`.
3. Add metadata to the dataset `images` array:

```jsonc
{ "id": "img-volva-1", "asset": "amanita-volva-01",
  "alt": { "it": "…" }, "caption": { "it": "…" },
  "author": "…", "copyrightOwner": "…", "licence": "CC BY 4.0",
  "sourceUrl": "https://…", "status": "draft" }
```

4. Reference `img-volva-1` from a question, option or group (`images`).

If the asset is missing or nothing is referenced, nothing is rendered (no empty
frame).
