import type { Locale } from './index';

/**
 * Privacy policy shown in the app (/privacy) and used for the store listings.
 * It describes the current app: everything stays on the device. Update it
 * before connecting a real account or payment provider.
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
          'MycoForma non raccoglie dati personali e non li invia a nessun server. Tutto ciò che inserisci resta su questo dispositivo.',
        ],
      },
      {
        title: 'Cosa resta sul dispositivo',
        body: [
          'Le risposte del riconoscimento in corso e la lingua scelta.',
          "Se crei un account (facoltativo): nome, email e password. La password è salvata solo in forma cifrata (hash) e non è mai leggibile, nemmeno da noi.",
          'Lo storico dei riconoscimenti e le note che aggiungi, se hai un account.',
          'Questi dati non lasciano il dispositivo: non abbiamo un server e non possiamo vederli.',
        ],
      },
      {
        title: 'Cosa non usiamo',
        body: [
          'Niente posizione GPS, fotocamera, foto, contatti o microfono.',
          'Niente pubblicità, statistiche di utilizzo o tracciamento, e nessun servizio di terze parti che riceva i tuoi dati.',
        ],
      },
      {
        title: 'Cancellare i dati',
        body: [
          "Account → Elimina account cancella l'account, lo storico e il piano. Disinstallando l'app si cancella tutto ciò che contiene.",
        ],
      },
      {
        title: 'Acquisti',
        body: ['Questa versione non vende nulla: i piani a pagamento non sono ancora attivi.'],
      },
      {
        title: 'Modifiche',
        body: [
          "Se in futuro l'app userà account online o pagamenti, questa informativa sarà aggiornata prima che cambi qualcosa per te.",
        ],
      },
    ],
  },
  en: {
    title: 'MycoForma privacy policy',
    updated: `Last updated: ${PRIVACY_UPDATED}`,
    sections: [
      {
        title: 'In short',
        body: ['MycoForma does not collect personal data and sends nothing to any server. Everything you enter stays on this device.'],
      },
      {
        title: 'What stays on the device',
        body: [
          'The answers of the identification in progress and the language you chose.',
          'If you create an account (optional): name, email and password. The password is stored only in hashed form and can never be read, not even by us.',
          'Your identification history and the notes you add, if you have an account.',
          'This data never leaves the device: we have no server and cannot see it.',
        ],
      },
      {
        title: 'What we do not use',
        body: [
          'No GPS location, camera, photos, contacts or microphone.',
          'No advertising, usage analytics or tracking, and no third-party service receives your data.',
        ],
      },
      {
        title: 'Deleting your data',
        body: ['Account → Delete account deletes the account, its history and its plan. Uninstalling the app deletes everything it holds.'],
      },
      {
        title: 'Purchases',
        body: ['This version sells nothing: paid plans are not active yet.'],
      },
      {
        title: 'Changes',
        body: ['If the app later uses online accounts or payments, this policy will be updated before anything changes for you.'],
      },
    ],
  },
};
