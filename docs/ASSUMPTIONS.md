# Assumptions

1. **Transcription.** Both diagrams (p. 34 and 35) are transcribed in full into
   `data/draft/`. Labels and names are verbatim; question sentences are written
   for the app. Interpretation choices (volva question, combined options,
   dotted cross-links, radial option order) are listed in the review report §2.
   No taxa were added from general knowledge.
2. **Project location.** A new independent project at `~/MycoForma`; MambApp was
   not modified.
3. **Folder layout.** Routes in `app/` at the project root, as the brief lists
   (Expo's template default is `src/app/`). Theme tokens live in `theme/`.
4. **"Non so".** Ends the session with an inconclusive result (after showing how
   to observe the characteristic). It is never routed as an answer. Going back
   removes it. The result lists every group reachable from that question as
   "non esclusi".
5. **Changing an answer** re-opens that question and discards every later
   answer (they may no longer be on the path).
6. **Question number** = position on the current path (no percentage bar).
7. **Session resume** only if the stored session's dataset id **and version**
   match; otherwise it is discarded.
8. **Unset `EXPO_PUBLIC_APP_ENV`** in a non-dev build means production (safe
   default: no unvalidated content).
9. **Accounts/subscriptions** (scope change requested during development):
   optional; guests keep full access to the key, glossary and safety info.
   Registered users get a history. A "Plus" plan exists as a placeholder. Real
   providers are not chosen yet, so local dev placeholders are used and disabled
   in production.
10. **History** records only sessions finished while signed in; sessions finished
    as a guest are not imported on later sign-in.
11. **Glossary definitions** are original short definitions written for this app
    (not copied from the source), all marked draft.
12. **Italian tagline**: "Non limitarti a riconoscere. Impara a osservare." —
    translation of the brand tagline, to be confirmed.
13. **Logo**: placeholder (letter "M" in a circle); the template's icons are still
    used for the app icon/splash.
14. **Languages.** Italian and English are both enabled. The app picks the starting
    language from the device's country, with no network call: Italian if the
    device's region or time zone is Italy (or San Marino / Vatican City) or if
    Italian is among its languages, English otherwise. The user's choice in the
    IT/EN switch is remembered and always wins. The English translations of the disclaimer,
    questions, glossary and key are drafts for review. Taxon names and the
    notes printed next to them in the diagrams (e.g. "(con volva)") are kept in
    the original language.
