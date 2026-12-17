# MycoForma sugli store: versione di prova per i micologi

Obiettivo: far provare l'app ai micologi **prima** di qualsiasi uscita pubblica,
con la chiave dei diagrammi p. 34–35 visibile anche se è ancora una bozza.

## Quale build usare

| Profilo EAS | Per chi | Chiave dei diagrammi (bozza) | Acquisti simulati |
|---|---|---|---|
| `store-test` | Micologi: Google Play **test interno** e Apple **TestFlight** | **Sì**, con l'etichetta BOZZA | No |
| `production` | Uscita pubblica, solo a contenuti validati | No: le bozze sono escluse | No |
| `preview` | APK da installare a mano su Android (senza store) | Sì | Sì (simulati) |

Una build `store-test` **non va mai promossa a produzione**. Per l'uscita pubblica
serve una build `production` fatta dopo la validazione dei micologi.

```bash
npx eas-cli build --profile store-test --platform android
npx eas-cli build --profile store-test --platform ios
```

Su iOS la prima volta il terminale chiede l'Apple ID: lo scrivi tu. Avvialo con
`EXPO_NO_KEYCHAIN=1` davanti al comando, come per MambApp.

## Google Play: test interno (il più veloce)

Il **test interno** arriva fino a 100 tester, non passa dalla revisione di Google e
non ha la regola dei 12 tester per 14 giorni (quella vale solo per andare in produzione).

1. Play Console → **Crea app**: nome "MycoForma", app, gratuita.
2. Test → **Test interno** → Tester: crea una lista con le email Google (Gmail)
   dei micologi.
3. **Crea nuova release** → carica il file `.aab` scaricato dalla build EAS.
4. Copia il **link di partecipazione** e mandalo ai micologi: lo aprono dal
   telefono, accettano e installano l'app da Play Store.

Prima della release la Console chiede di compilare la sezione **Contenuti dell'app**:

- **Norme sulla privacy**: l'indirizzo dell'informativa (vedi sotto).
- **Sicurezza dei dati**: "L'app non raccoglie né condivide dati" (tutto resta
  sul dispositivo; i dati salvati solo in locale non contano come raccolti).
- **Accesso all'app**: tutte le funzioni sono accessibili senza account.
- **Annunci**: nessuno. **Pubblico di destinazione**: 18+ (o 13+), non per bambini.
- **Classificazione dei contenuti**: categoria "Riferimento, notizie o istruzione";
  nessun contenuto sensibile.

## Apple: TestFlight

1. App Store Connect → App → **+ Nuova app**: iOS, nome "MycoForma", lingua
   principale Italiano, bundle ID `com.mycoforma.app` (lo registra EAS alla prima
   build), SKU `mycoforma`.
2. Carica la build: `npx eas-cli submit --profile store-test --platform ios`
   (oppure la carica EAS a fine build, se lo scegli quando te lo chiede).
3. TestFlight → **Test esterni** → nuovo gruppo "Micologi" → aggiungi la build.
   La prima build esterna passa una breve revisione Apple (di solito un giorno).
4. Attiva il **link pubblico** del gruppo e mandalo ai micologi: installano
   l'app TestFlight e poi MycoForma. Funziona con qualsiasi email.

Per i test esterni Apple chiede: descrizione della beta, email per i commenti e
l'indirizzo dell'informativa sulla privacy.

**Testo suggerito per "Cosa testare":**
> Versione di prova per micologi. Seguite la chiave "Diagrammi p. 34–35 (BOZZA)":
> controllate domande, risposte, glossario e gruppi finali. Segnalate errori e
> proposte indicando la domanda e la risposta scelta. Non è una versione per il
> pubblico e non dà indicazioni sulla commestibilità.

## Informativa sulla privacy

Il testo è in `locales/privacy.ts` (italiano e inglese) ed è nell'app in
Informazioni → Informativa sulla privacy. Gli store vogliono però un **indirizzo
web pubblico**. Due strade:

- pubblicare la versione web su Expo (`npx eas-cli deploy`) e usare
  `https://<nome>.expo.app/privacy`, come per MambApp;
- oppure mettere lo stesso testo su un sito o una pagina che hai già.

Manca ancora l'**email di contatto** (`PRIVACY_CONTACT` in `locales/privacy.ts`):
gli store la richiedono.

## Prima dell'uscita pubblica (non ora)

- Validazione dei micologi della chiave e del glossario (stato `validated`).
- Revisione delle traduzioni inglesi e dell'avviso di sicurezza.
- Account online reali e pagamenti con gli acquisti degli store: oggi gli account
  sono solo sul dispositivo e i piani a pagamento sono disattivati nelle build per
  gli store.
- Screenshot e testi della scheda dello store.
