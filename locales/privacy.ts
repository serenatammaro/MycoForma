import type { Locale } from './index';

/**
 * Privacy policy shown in the app (/privacy) and used for the store listings.
 * Online accounts are on Supabase (server in the EU); no payments yet.
 * Update it before adding payments or any other service.
 */
export const PRIVACY_CONTACT = ''; // TODO: contact email for privacy requests, required by the stores
export const PRIVACY_UPDATED = '2026-12-17';

export interface PrivacySection {
  title: string;
  body: string[];
}

export const PRIVACY_POLICY: Record<Locale, { title: string; updated: string; sections: PrivacySection[] }> = {
  it: {
    title: 'Informativa sulla privacy di MycoForma',
    updated: `Ultimo aggiornamento: ${PRIVACY_UPDATED}`,
    sections: [
      {
        title: 'In breve',
        body: [
          "MycoForma si usa anche senza account: in quel caso nessun dato personale lascia il dispositivo.",
          "Se crei un account, salviamo solo ciò che serve a farlo funzionare: email, nome, ruolo e lo storico dei tuoi riconoscimenti.",
        ],
      },
      {
        title: 'Dati dell\'account (facoltativo)',
        body: [
          'Email e password per accedere. La password è gestita dal servizio di autenticazione in forma cifrata: nessuno può leggerla.',
          'Il nome che scegli e il ruolo (utente, micologo o admin). Il ruolo lo assegna un amministratore e decide se vedi le chiavi in bozza.',
          'Lo storico dei riconoscimenti conclusi: caratteri osservati, gruppi compatibili, data e le note che aggiungi.',
          "Solo per micologi e admin: le modifiche ai testi e le foto che caricano, con il nome dell'autore indicato nella didascalia. Ogni modifica è registrata con chi l'ha fatta e quando.",
        ],
      },
      {
        title: 'Dove sono i dati e chi li vede',
        body: [
          "I dati dell'account sono conservati su Supabase, il fornitore del database e degli accessi, su server nell'Unione Europea.",
          "Solo tu vedi il tuo storico. Gli amministratori di MycoForma vedono nome, email e ruolo degli utenti per assegnare i ruoli.",
          'Non vendiamo né condividiamo i dati con altri, e non li usiamo per pubblicità.',
        ],
      },
      {
        title: 'Cosa resta solo sul dispositivo',
        body: ['Le risposte del riconoscimento in corso e la lingua scelta.'],
      },
      {
        title: 'Cosa non usiamo',
        body: [
          'Niente posizione GPS, fotocamera, foto, contatti o microfono.',
          'Niente pubblicità, statistiche di utilizzo o tracciamento.',
        ],
      },
      {
        title: 'Cancellare i dati',
        body: [
          "Account → Elimina account cancella subito dal server l'account, il profilo e lo storico. Puoi anche cancellare singole voci dello storico.",
        ],
      },
      {
        title: 'Acquisti',
        body: ['Questa versione non vende nulla: i piani a pagamento non sono ancora attivi.'],
      },
      {
        title: 'Modifiche',
        body: ["Se l'app userà nuovi servizi o pagamenti, questa informativa sarà aggiornata prima."],
      },
    ],
  },
  en: {
    title: 'MycoForma privacy policy',
    updated: `Last updated: ${PRIVACY_UPDATED}`,
    sections: [
      {
        title: 'In short',
        body: [
          'MycoForma works without an account: then no personal data leaves the device.',
          'If you create an account, we keep only what it needs to work: email, name, role and your identification history.',
        ],
      },
      {
        title: 'Account data (optional)',
        body: [
          'Email and password to sign in. The password is handled by the sign-in service in hashed form: nobody can read it.',
          'The name you choose and your role (user, mycologist or admin). An administrator assigns the role, which decides whether you see the draft keys.',
          'The history of finished identifications: observed features, compatible groups, date and the notes you add.',
          'Mycologists and admins only: the text changes and photos they upload, with the author named in the caption. Each change is logged with who made it and when.',
        ],
      },
      {
        title: 'Where the data is and who sees it',
        body: [
          'Account data is stored on Supabase, the database and sign-in provider, on servers in the European Union.',
          'Only you see your history. MycoForma administrators see users\' name, email and role in order to assign roles.',
          'We do not sell or share the data with anyone, and do not use it for advertising.',
        ],
      },
      {
        title: 'What stays on the device only',
        body: ['The answers of the identification in progress and the language you chose.'],
      },
      {
        title: 'What we do not use',
        body: ['No GPS location, camera, photos, contacts or microphone.', 'No advertising, usage analytics or tracking.'],
      },
      {
        title: 'Deleting your data',
        body: ['Account → Delete account immediately deletes the account, profile and history from the server. You can also delete single history entries.'],
      },
      {
        title: 'Purchases',
        body: ['This version sells nothing: paid plans are not active yet.'],
      },
      {
        title: 'Changes',
        body: ['If the app adds new services or payments, this policy will be updated first.'],
      },
    ],
  },
};
