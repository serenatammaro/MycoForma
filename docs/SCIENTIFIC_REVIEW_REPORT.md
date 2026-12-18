# Scientific content review report (draft)

**Dataset:** `diagrammi-p34-35` v0.1.0-draft — `data/draft/diagrammi-p34-35.draft.json`
(generated from `scripts/build-draft-key.mjs`: edit the script, then run `node scripts/build-draft-key.mjs`)
**Glossary:** `data/glossary.json` v0.2.0-draft (27 entries)
**Status:** DRAFT. It is not enabled in production builds.

## 1. What was transcribed

The two diagrams "Funghi a lamelle" (p. 34/77) and "Funghi epigei senza lamelle"
(p. 35/77) were transcribed in full: 24 questions, 37 result boxes and 101
names (genera, families, an order, 5 species, 2 informal groups).

* **Kept exactly as printed:** box labels (used as answer labels), names,
  "p.p.", "s.l.", "cfr.", "…", and the notes or brackets printed next to a name.
  Annotations are stored **per box**, because the same name can be printed
  differently in different boxes.
* **Written for the app:** the question sentences, the "how to observe" texts
  and the help texts. The diagrams have boxes, not questions. All of them need
  review.
* **Not added:** no genera, species or rules beyond what the diagrams show.
  Nomenclature has not been modernised.

`tests/transcription.test.ts` checks every path against the expected names, so
any later edit that changes the transcription is caught.

## 2. Interpretation choices to confirm

| # | Where | Choice made | Alternative |
|---|---|---|---|
| 1 | Root | "Il fungo presenta lamelle?" (required by the brief) combines the two page titles | — |
| 2 | p. 34, rosa → eterogenei | The box "Pluteus (senza volva) / Volvariella (con volva)" became a **volva question** — **confirmed by the project owner (2026-12-13)**; the mycologist should still validate it | One result listing both genera with their annotations |
| 3 | p. 34, bianca | "Funghi eterogenei, lamelle libere" vs "Funghi omogenei, lamelle non libere": each option combines two characteristics | Split into two questions. The diagram gives no outcome for mixed combinations, so users must answer "Non so" |
| 4 | p. 35, radial layouts | 7 options (with cap) and 9 options (without cap) in a single multiple-choice question; the order is not given by the diagram | Group the options into sub-questions (e.g. hymenophore type first, then shape) |
| 5 | p. 35, dotted lines | The dotted lines from "Assenza di un vero e proprio cappello" became the options "Imenoforo ad aculei" and "Imenoforo a tubuli e pori", leading to the **same** boxes as the cap branch (Hydnaceae/Pseudohydnum; Polyporaceae s.l.) | — |
| 6 | p. 35, tubuli e pori | "(Boletaceae)" treated as the label of the intermediate box (not a result) | — |
| 7 | Brackets | Meaning of names in brackets (e.g. "(Laccaria)", "(Tubaria)", "(Cordyceps)", "(Coprinus comatus)") not explained in the source; shown as printed | Explain in the UI, e.g. "atypical" or "only some species", once confirmed |

## 3. Items that appear in more than one box (multiple paths)

These are shown as printed. They are not errors, but the UI should not imply
that one path is the "right" one.

* Inocybe, Hebeloma: "Con cortina" **and** "Senza velo parziale"; Hebeloma radicosum also under "Con anello".
* Agrocybe p.p.: "Con anello" **and** "Senza velo parziale".
* Gymnopilus spectabilis ("Con anello") vs Gymnopilus ("Senza velo parziale"); Cortinarius caperatus vs Cortinarius.
* Lepista p.p.: terricoli (decorrenti) **and** carnosi (non decorrenti).
* Laccaria: "(Laccaria)" under lamelle ceracee **and** "Laccaria" under più esili.
* Coprinus comatus "(…)" under con anello vs Coprinus under senza anello; Panaeolus semiovatus vs Panaeolus.
* Suillus: Boletaceae con anello **and** senza anello.
* Leotia, Cudonia: chiodo (with cap) **and** chiodo o spatola (without cap). Cordyceps: in brackets with cap; without brackets under chiodo/spatola **and** clava/trombetta.
* Craterellus p.p.: imenoforo pliciforme **and** clava o trombetta.
* Phallus (sella, coppa o ditale) and "cfr. Phallales (esemplari giovani)" (globose).

## 4. Nomenclature the reviewer should check (flagged, not changed)

The following are kept as printed. These are possible points to discuss, not
corrections:

* **Coprinus** (senza anello): traditionally a broad genus; many species have
  since been moved to other genera.
* **Collybia**, **Clitocybe**, **Xerula**, **Lentinus**: traditional broad
  concepts that may have been split or redefined.
* **Gymnopilus spectabilis**, **Cortinarius caperatus**: names in use vary
  between sources.
* **Boletaceae** box: some of the genera listed (e.g. Suillus, Gyroporus,
  Gyrodon) are placed by many authors in other families.
* **Polyporaceae s.l.**, **Hydnaceae**, **Ascomiceti**, **Generi lepiotoidi**:
  broad or informal groups; the diagram does not list their members (except
  examples for Ascomiceti).
* **Mitrophora**, **Xerocomus**, **Porphyrellus**: the genus concepts may differ
  in current literature.

## 5. Scope limitations of the source

* Only **epigeous** fungi without gills are covered; hypogeous fungi are not.
* Lamellate boletes and similar groups that sit "between" the two pages are not
  covered.
* Size criteria ("medio-grandi", "più esili") are not quantified.
* The spore-print categories are colour ranges (gradient bars in the diagram);
  intermediate colours have no stated rule.
* A beginner may confuse the pliciform hymenophore with gills; the root question
  warns about it, but the risk remains.

## 6. Glossary

27 short definitions written for this app (not copied from the source), all
`draft`. Added for the diagrams: *Fungo omogeneo*, *Fungo eterogeneo*,
*Imenoforo pliciforme*, *Imenoforo separabile*. Please check in particular:
omogeneo/eterogeneo, lamelle ceracee, cortina, mitra, gleba/peridio.

## 7. Safety review of the app behaviour

* No edibility information anywhere. The disclaimer is shown at first launch, on
  every result and on the info screen.
* "Non so" is never treated as "no". It ends the session with an inconclusive
  outcome and lists the groups **not excluded** so far.
* Results are labelled "Gruppi micologici compatibili", with a limitations
  paragraph saying that unlisted groups can still be present.
* History entries record "gruppi compatibili", not identifications.
* The app never suggests tasting.
* Note for the reviewer: the key reaches several genera that contain deadly
  species (e.g. Amanita, Galerina, Lepiota among the "generi lepiotoidi",
  Cortinarius, Gyromitra). The app shows **no** edibility information by
  design; please confirm the general disclaimer is enough, or whether a fixed
  reminder should appear on every result.

## 8. Release checklist (scientific)

- [ ] Question sentences, help and "how to observe" texts reviewed.
- [ ] Interpretation choices in §2 confirmed or changed.
- [ ] Every node, group, glossary entry and image set to `validated`.
- [ ] `review` record filled in by a qualified mycologist.
- [ ] Source fully cited and reuse rights verified (`rightsVerified: true`). Source: AA. VV., *Primi passi in micologia*, Gruppo Micologico G. Bresadola, Trento, nuova serie 51–53, pp. 34–35 (year to be added). Authorisation to reproduce must be requested from the Gruppo Micologico G. Bresadola (bresadola@muse.it) **before any public release**; the in-app publication requires the admin to confirm it.
- [ ] Dataset moved to `data/validated/` and `npm run validate-data` passes.
