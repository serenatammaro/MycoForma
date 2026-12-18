# MycoForma sugli store: test con micologi e partecipanti

Obiettivo: far provare l'app a micologi e altri partecipanti prima dell'uscita
pubblica. Solo i micologi vedono la chiave tratta da “Primi passi in micologia” (AA. VV., Gruppo Micologico G. Bresadola, Trento, nuova serie 51–53, pp. 34–35), ancora in bozza.

## Una sola app, contenuti diversi per ruolo

C'è **una sola build** (profilo EAS `production`) per tutti i partecipanti. Cosa si
vede dipende dal ruolo dell'account, assegnato da un admin:

| Ruolo | Chi | Vede la chiave dei diagrammi (BOZZA) |
|---|---|---|
| nessun account / Utente | partecipanti, pubblico | No: solo contenuti validati |
| Micologo | i revisori | Sì, con l'etichetta BOZZA |
| Admin | tu | Sì, e in Account → Gestione utenti assegna i ruoli |

Il ruolo è salvato sul server (Supabase) e lo può cambiare solo un admin: un
utente non può darselo da solo. Quando l'admin cambia un ruolo, la persona lo
vede alla riapertura dell'app.

Finché nessuna chiave è validata, chi non è micologo vede la schermata iniziale
senza chiavi: va bene per i test, non per l'uscita pubblica.

```bash
npx eas-cli build --profile production --platform android
npx eas-cli build --profile production --platform ios
```

Su iOS, se il terminale chiede l'Apple ID, lo scrivi tu (avvia il comando con
`EXPO_NO_KEYCHAIN=1` davanti, come per MambApp).

## Supabase (account e ruoli)

1. Su https://supabase.com crea un progetto "mycoforma", regione **Europa**
   (es. Frankfurt). La password del database la scegli tu e non serve all'app.
2. SQL Editor → incolla `supabase/migrations/001_accounts_roles_history.sql` → Run.
3. Project Settings → API: copia **Project URL** e **Publishable key** in
   `eas.json` (profilo `production`, variabili `EXPO_PUBLIC_SUPABASE_URL` e
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Sono valori pubblici.
4. Registrati nell'app con la tua email, poi nel SQL Editor:
   `update public.profiles set role = 'admin' where email = 'la-tua-email';`
5. Authentication → Sign In / Providers → Email: con "Confirm email" attivo chi
   si registra deve aprire il link nella mail prima di accedere. Il servizio email
   gratuito di Supabase manda poche email all'ora: per molti tester conviene un
   SMTP proprio (come per MambApp) o disattivare la conferma durante i test.

## Modifiche dei micologi (testi e foto)

Esegui anche `supabase/migrations/002_content_edits_photos.sql` nel SQL Editor.

- Un Micologo o Admin, in home, preme **Attiva modifica**. Su ogni domanda,
  risposta, gruppo finale e voce del glossario compaiono **✎ Modifica testi**
  (italiano e inglese) e **＋ Foto dalla galleria / Scatta foto**.
- Foto: dei caratteri (lamelle, tubuli, anello, volva…) su domande, risposte e
  glossario; dei funghi interi sui gruppi finali. Per ogni foto servono autore,
  licenza e la conferma di averne i diritti. Le foto sono ridotte a 1600 px.
- Le modifiche si vedono subito da micologi e admin; ogni modifica è registrata
  (chi, quando, testo prima e dopo) nella tabella `content_edit_log`.
- Il percorso della chiave (quale risposta porta a quale domanda) non si cambia
  dall'app: va chiesto e si aggiorna in una nuova versione.

## Pubblicazione e autorizzazione

Il pubblico vede la chiave solo quando un admin, in Account → Gestione utenti →
Pubblicazione delle chiavi, preme **Valida e pubblica**. Il server lo accetta solo
se l'admin conferma di avere l'**autorizzazione scritta del titolare dei diritti**
e ne indica il riferimento.

Per la chiave tratta da *Primi passi in micologia* (AA. VV., Gruppo Micologico
G. Bresadola, Trento, nuova serie 51–53, pp. 34–35) l'autorizzazione va chiesta
al Gruppo Micologico G. Bresadola: bresadola@muse.it.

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
- **Sicurezza dei dati**: raccoglie *Email*, *Nome* e *Altri contenuti generati
  dall'utente* (storico e note), per "Gestione dell'account" e "Funzionalità
  dell'app"; non condivisi; crittografati in transito; l'utente può chiederne
  l'eliminazione (dall'app: Account → Elimina account). Account facoltativo.
- **Accesso all'app**: le funzioni pubbliche sono accessibili senza account. Per
  la revisione dai a Google un account con ruolo Micologo, così vede anche la
  chiave in bozza.
- **Annunci**: nessuno. **Pubblico di destinazione**: 18+ (o 13+), non per bambini.
- **Classificazione dei contenuti**: categoria "Riferimento, notizie o istruzione";
  nessun contenuto sensibile.

## Apple: TestFlight

1. App Store Connect → App → **+ Nuova app**: iOS, nome "MycoForma", lingua
   principale Italiano, bundle ID `com.mycoforma.app` (lo registra EAS alla prima
   build), SKU `mycoforma`.
2. Carica la build: `npx eas-cli submit --profile production --platform ios`
   (oppure la carica EAS a fine build, se lo scegli quando te lo chiede).
3. TestFlight → **Test esterni** → nuovo gruppo "Micologi" → aggiungi la build.
   La prima build esterna passa una breve revisione Apple (di solito un giorno).
4. Attiva il **link pubblico** del gruppo e mandalo ai micologi: installano
   l'app TestFlight e poi MycoForma. Funziona con qualsiasi email.

Per i test esterni Apple chiede: descrizione della beta, email per i commenti,
l'indirizzo dell'informativa sulla privacy e un **account di prova** per il
revisore (dagli il ruolo Micologo).

**Testo suggerito per "Cosa testare":**
> Versione di prova. I micologi, dopo che l'admin ha assegnato loro il ruolo, vedono la chiave da “Primi passi in micologia”, pp. 34–35 (BOZZA):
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
- Pagamenti con gli acquisti degli store: oggi i piani a pagamento sono
  disattivati nelle build per gli store.
- Recupero password dimenticata (oggi manca).
- Screenshot e testi della scheda dello store.
