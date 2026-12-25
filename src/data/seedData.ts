import type { GuidedExample, JournalEntry } from '../types/peopleLens.ts';

export const GUIDED_EXAMPLES: GuidedExample[] = [
  {
    id: 'ex-ceo-partnership',
    label: 'CEO per partnership',
    input: {
      scenario: 'CEO / Partnership',
      roleContext:
        'Sono co-fondatore di un’azienda di servizi B2B. Sto dialogando con Chiara, CEO di una realtà complementare con 60 dipendenti, molto orientata a tempi rapidi e numeri netti.',
      whatHappened:
        'Dopo la prima call conoscitiva mi ha scritto: "Interessante la visione, ma mandami una pagina con modello economico, chi fa cosa e un pilota misurabile prima di coinvolgere il mio team".',
      desiredImprovement:
        'Conquistare la sua fiducia e chiudere una collaborazione pilota di 60 giorni senza perdere slancio.',
      currentMethod:
        'Di solito invio una presentazione aziendale completa da 20 slide e chiedo una seconda call esplorativa di un’ora.',
    },
  },
  {
    id: 'ex-commercialista',
    label: 'Confronto con commercialista',
    input: {
      scenario: 'Commercialista / Contabile',
      roleContext:
        'Gestisco una PMI in crescita. Il nostro commercialista segue l’azienda da 4 anni, è molto scrupoloso sulla normativa ma risponde in modo essenziale e formale.',
      whatHappened:
        'Nell’ultimo mese abbiamo avuto due scambi lenti: gli ho chiesto come ottimizzare i costi di una nuova assunzione e ha risposto solo "servono dati precisi e almeno due settimane di anticipo".',
      desiredImprovement:
        'Passare da un rapporto reattivo sulle scadenze a un confronto proattivo che aiuti l’azienda a decidere meglio.',
      currentMethod:
        'Spesso gli mando vocali su WhatsApp o domande sparse via email man mano che sorgono i dubbi.',
    },
  },
  {
    id: 'ex-notaio',
    label: 'Atto con notaio',
    input: {
      scenario: 'Notaio / Legale',
      roleContext:
        'Stiamo preparando l’ingresso di un nuovo socio di minoranza. Il notaio ha molta esperienza in operazioni societarie e protegge rigorosamente la correttezza formale dell’atto.',
      whatHappened:
        'Lo studio ha rimandato indietro la bozza preliminare chiedendo l’elenco completo degli allegati firmati e la formulazione esatta delle clausole prima di fissare la data del rogito.',
      desiredImprovement:
        'Velocizzare il rogito evitando imprevisti dell’ultimo minuto e tutelando sia l’azienda sia il rapporto con il nuovo socio.',
      currentMethod:
        'Invio i documenti uno alla volta quando li ricevo dai soci e chiedo date provvisorie prima che il fascicolo sia chiuso.',
    },
  },
  {
    id: 'ex-priorita',
    label: 'Priorità in disaccordo',
    input: {
      scenario: 'Collega/Team',
      roleContext:
        'Sono Product Designer, Marco è Tech Lead da 3 anni nello stesso team. Collaboriamo bene sul piano umano ma sotto rilascio diventiamo sbrigativi.',
      whatHappened:
        'Durante la sprint review ha commentato: "Queste rifiniture grafiche ora ci rallentano e basta, non sono prioritarie". Mi sono sentita sminuita davanti agli altri.',
      desiredImprovement:
        'Chiarire i criteri di priorità senza metterci sulla difensiva e concordare come gestire i dettagli di qualità nei prossimi sprint.',
      currentMethod:
        'Porto le proposte di rifinitura direttamente durante la sprint review plenaria.',
    },
  },
];

export const INITIAL_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'seed-chiara-ceo',
    title: 'Chiara (CEO) · Partnership pilota 60 giorni',
    createdAt: '2026-12-23T08:45:00.000Z',
    updatedAt: '2026-12-24T10:10:00.000Z',
    status: 'Da iniziare',
    isSeeded: true,
    input: GUIDED_EXAMPLES[0].input,
    analysis: {
      titoloSuggerito: 'Chiara (CEO) · Partnership pilota 60 giorni',
      fattiRilevati: [
        'Chiara ha dichiarato che la visione è interessante.',
        'Ha chiesto una sola pagina con modello economico, ruoli e proposta di pilota misurabile prima di coinvolgere il suo team.',
        'Il tuo approccio abituale prevede un deck da 20 slide e una call esplorativa di un’ora.',
      ],
      domandeMancanti: [
        'Quale metrica commerciale conta di più per Chiara in questo trimestre?',
      ],
      profiloInterlocutore: {
        stileProbabile: 'Decisionista sintetico',
        premessa:
          'Ipotesi di stile basata sul messaggio ricevuto: da verificare nel prossimo scambio.',
        leveDiFiducia: [
          'Sintesi netta: numeri, perimetro e responsabilità in una sola vista.',
          'Rispetto del tempo del suo team prima di chiedere nuovi incontri.',
        ],
        aspettiBoost: [
          {
            ambito: 'Per te',
            leva: 'Alleni una comunicazione esecutiva essenziale che accelera tutte le trattative future.',
          },
          {
            ambito: 'Per l’azienda',
            leva: 'Un pilota circoscritto e misurabile può validare un nuovo canale commerciale senza immobilizzare risorse.',
          },
        ],
      },
      previsioneMetodo: {
        rischioAttrito: 'Alto',
        sintesiRischio:
          'Inviare un deck da 20 slide e chiedere un’altra call di un’ora va nella direzione opposta rispetto a quanto chiesto esplicitamente da Chiara.',
        perchePuoFallire: [
          {
            attrito: 'Eccesso di presentazione rispetto alla decisione richiesta',
            segnaleAnticipo: 'Risposta ritardata o delega generica a un collaboratore senza data.',
            aggiustamento: 'Riduci tutto a una sola pagina (Executive Brief) con 3 blocchi: valore, numeri, pilota.',
          },
          {
            attrito: 'Call di un’ora senza agenda decisionale',
            segnaleAnticipo: 'Richiesta di spostare la riunione più volte.',
            aggiustamento: 'Proponi una call decisionale di 20 minuti solo dopo l’invio della pagina.',
          },
        ],
        metodoConsigliato:
          'Prima decisione in 1 pagina, poi allineamento rapido di 20 minuti con ruoli e metriche del pilota già scritti.',
      },
      positivoERisorse: {
        sintesi:
          'Chiara ti ha già dato un segnale molto favorevole: non ha chiuso la porta, ma ti ha indicato esattamente cosa le serve per coinvolgere il suo team.',
        punti: [
          'Apprezza già la visione di base della collaborazione.',
          'Chiedendo un pilota misurabile protegge il successo concreto della partnership.',
          'Un interlocutore diretto riduce tempi morti e riunioni improduttive.',
        ],
      },
      bisogniEProspettiva: {
        premessa:
          'Ipotesi plausibili sui vincoli di una CEO che guida 60 persone, da confermare con lei.',
        ipotesi: [
          {
            bisogno: 'Protezione del focus del team',
            spiegazione: 'Vuole evitare di distogliere persone chiave prima che l’accordo economico sia chiaro.',
          },
          {
            bisogno: 'Rischio controllato',
            spiegazione: 'Un pilota con metriche e durata definite rende l’esperimento facile da approvare.',
          },
        ],
      },
      opportunitaMiglioramento: {
        sintesi:
          'Costruire una scheda standard "One-Pager Partnership" migliora questa trattativa e diventa un asset riutilizzabile per tutti i prossimi contatti CEO.',
        impatti: [
          'Ciclo di approvazione più breve con i decisori aziendali.',
          'Criteri di successo chiari sin dal giorno uno del pilota.',
        ],
      },
      azioniEDomande: [
        {
          tipo: 'Azione',
          testo: 'Prepara una sola pagina con 4 righe ciascuna per: obiettivo comune, ripartizione ricavi/costi, chi fa cosa, durata e KPI del pilota.',
          obiettivo: 'Rispondere esattamente al formato richiesto senza attriti.',
        },
        {
          tipo: 'Domanda',
          testo: '«Quale risultato minimo renderebbe questo pilota un successo evidente per te dopo 60 giorni?»',
          obiettivo: 'Ancorare il progetto alla sua reale priorità di business.',
        },
      ],
      bozzaMessaggio: {
        canaleSuggerito: 'Email',
        collaborativa: {
          oggetto: 'One-pager pilota partnership (60 giorni)',
          testo:
            'Ciao Chiara, grazie per la chiarezza: condivido pienamente l’idea di coinvolgere il team solo con basi nette. Ti allego una sola pagina con modello economico, ruoli e proposta di pilota da 60 giorni.\n\nQuale risultato minimo la renderebbe davvero utile per voi a fine pilota? Se la struttura ti torna, facciamo 20 minuti questa settimana per validare gli ultimi dettagli.',
        },
        diretta: {
          oggetto: 'Sintesi 1 pagina · Pilota partnership',
          testo:
            'Ciao Chiara, come richiesto ecco in allegato la sintesi di una pagina con modello economico, responsabilità e KPI del pilota da 60 giorni. Fammi sapere se l’impostazione è ok e quando preferisci fare 20 minuti per confermare i prossimi passi.',
        },
      },
      segnaleSuccesso: {
        indicatore:
          'Chiara approva la struttura del pilota e fissa la call operativa coinvolgendo il referente del suo team entro 7 giorni.',
        orizzonte: 'Entro 1 settimana',
      },
    },
    notes: [],
  },
  {
    id: 'seed-commercialista',
    title: 'Commercialista · Da reattivo a confronto proattivo',
    createdAt: '2026-12-20T14:20:00.000Z',
    updatedAt: '2026-12-22T11:30:00.000Z',
    status: 'In corso',
    isSeeded: true,
    input: GUIDED_EXAMPLES[1].input,
    analysis: {
      titoloSuggerito: 'Commercialista · Da reattivo a confronto proattivo',
      fattiRilevati: [
        'Segue l’azienda da 4 anni con forte attenzione normativa.',
        'Ha risposto che per valutare l’assunzione servono dati precisi e almeno due settimane di anticipo.',
        'Finora le domande vengono inviate tramite vocali WhatsApp o email sparse.',
      ],
      domandeMancanti: [],
      profiloInterlocutore: {
        stileProbabile: 'Analitico prudente orientato alla conformità',
        premessa:
          'Ipotesi basata sulle risposte ricevute e sui 4 anni di storico: da validare con un breve incontro.',
        leveDiFiducia: [
          'Richieste scritte complete di numeri, scadenze e documenti in un unico invio.',
          'Preavviso adeguato rispetto al calendario fiscale.',
        ],
        aspettiBoost: [
          {
            ambito: 'Per te',
            leva: 'Riduce l’ansia decisionale e i cambi di rotta dell’ultimo minuto prima di assumere o investire.',
          },
          {
            ambito: 'Per l’azienda',
            leva: 'Trasforma lo studio fiscale da semplice centro costi a presidio strategico su margini e cassa.',
          },
        ],
      },
      previsioneMetodo: {
        rischioAttrito: 'Alto',
        sintesiRischio:
          'Vocali su WhatsApp e domande frammentate spingono uno studio analitico a mettersi sulla difensiva e a rispondere solo per tutela formale.',
        perchePuoFallire: [
          {
            attrito: 'Assenza di tracciabilità e dati mancanti nei vocali',
            segnaleAnticipo: 'Risposte brevi che chiedono di riscrivere o rimandano alla scadenza successiva.',
            aggiustamento: 'Raggruppa i quesiti in un’unica email mensile con una tabella essenziale (ipotesi, importi, data desiderata).',
          },
          {
            attrito: 'Richieste arrivate a ridosso della decisione',
            segnaleAnticipo: 'Frasi come "ormai è tardi per fare simulazioni".',
            aggiustamento: 'Fissa una revisione trimestrale fissa di 30 minuti per pianificare assunzioni e investimenti in anticipo.',
          },
        ],
        metodoConsigliato:
          'Scheda scritta unica 48 ore prima + call trimestrale di pianificazione con 3 decisioni sul tavolo.',
      },
      positivoERisorse: {
        sintesi:
          'Uno studio scrupoloso che conosce la storia dell’azienda da 4 anni è una garanzia preziosa contro errori fiscali costosi.',
        punti: [
          'Conoscenza storica dei conti aziendali.',
          'Chiarezza sulle condizioni necessarie per dare un parere solido (dati + preavviso).',
        ],
      },
      bisogniEProspettiva: {
        premessa:
          'Ipotesi tipiche di un consulente fiscale, da confermare durante il confronto.',
        ipotesi: [
          {
            bisogno: 'Tutela da errori di stima',
            spiegazione: 'Preferisce non sbilanciarsi su numeri parziali che potrebbero esporre l’azienda o lo studio.',
          },
          {
            bisogno: 'Gestione ordinata del carico',
            spiegazione: 'Concentra il lavoro per scadenze: richieste spot senza dati frammentano la giornata.',
          },
        ],
      },
      opportunitaMiglioramento: {
        sintesi:
          'Creare una routine trimestrale strutturata trasforma la contabilità in uno strumento di guida per la crescita.',
        impatti: [
          'Simulazioni di costo più rapide e precise prima delle assunzioni.',
          'Meno scambi ripetitivi su canali informali.',
        ],
      },
      azioniEDomande: [
        {
          tipo: 'Azione',
          testo: 'Sostituisci i vocali con un riepilogo email mensile ordinato contenente solo dati, ipotesi e domanda specifica.',
          obiettivo: 'Rendere immediata e completa l’analisi dello studio.',
        },
        {
          tipo: 'Domanda',
          testo: '«Quale checklist minima preferisci ricevere quando valutiamo una nuova assunzione o spesa?»',
          obiettivo: 'Costruire un formato di lavoro condiviso e duraturo.',
        },
      ],
      bozzaMessaggio: {
        canaleSuggerito: 'Email',
        collaborativa: {
          oggetto: 'Organizzazione richieste e simulazione nuova assunzione',
          testo:
            'Buongiorno, grazie per la precisione: per metterla nelle migliori condizioni di lavoro vorrei cambiare metodo e inviarle sempre un riepilogo unico e completo con almeno due settimane di anticipo.\n\nPer la nuova assunzione trova i dati principali qui sotto. Quale schema preferisce per i prossimi confronti? Le proporrei inoltre un punto fisso trimestrale di 30 minuti.',
        },
        diretta: {
          oggetto: 'Dati assunzione e nuovo metodo di confronto',
          testo:
            'Buongiorno, per rispettare i tempi di due settimane le invio i dati completi della nuova assunzione. D’ora in poi raggrupperò le richieste via email in un unico invio: le chiedo se possiamo fissare un incontro trimestrale di 30 minuti per pianificare insieme le prossime scelte.',
        },
      },
      segnaleSuccesso: {
        indicatore:
          'Prima risposta completa con stima numerica ricevuta entro 5 giorni lavorativi e calendario del primo incontro trimestrale confermato.',
        orizzonte: 'Entro 2 settimane',
      },
    },
    notes: [
      {
        id: 'note-comm-1',
        createdAt: '2026-12-22T11:30:00.000Z',
        text: 'Email inviata con tabella dei dati retributivi. Lo studio ha apprezzato il formato e ha confermato la simulazione per mercoledì.',
      },
    ],
  },
  {
    id: 'seed-marco-priorita',
    title: 'Marco · Priorità design e sviluppo',
    createdAt: '2026-12-18T09:30:00.000Z',
    updatedAt: '2026-12-21T16:15:00.000Z',
    status: 'Migliorato',
    isSeeded: true,
    input: GUIDED_EXAMPLES[3].input,
    analysis: {
      titoloSuggerito: 'Marco · Priorità design e sviluppo',
      fattiRilevati: [
        'In sprint review Marco ha detto che le rifiniture grafiche rallentano il rilascio e non sono prioritarie.',
        'La frase è stata pronunciata davanti al resto del team.',
        'In genere la collaborazione sul piano umano è positiva, ma diventa più rapida vicino ai rilasci.',
      ],
      domandeMancanti: [],
      profiloInterlocutore: {
        stileProbabile: 'Pragmatico orientato alla stabilità',
        premessa:
          'Ipotesi di stile basata sul comportamento in prossimità del rilascio: da verificare in 1:1.',
        leveDiFiducia: [
          'Separazione chiara tra ciò che blocca il rilascio e ciò che lo migliora.',
          'Confronto privato sui vincoli prima della riunione plenaria.',
        ],
        aspettiBoost: [
          {
            ambito: 'Per te',
            leva: 'Rafforzi la tua credibilità negoziale collegando ogni scelta UX a impatto e rischio reale.',
          },
          {
            ambito: 'Per l’azienda',
            leva: 'Rilasci più puntuali senza sacrificare la qualità percepita dal cliente finale.',
          },
        ],
      },
      previsioneMetodo: {
        rischioAttrito: 'Medio',
        sintesiRischio:
          'Portare le rifiniture direttamente in sprint review espone entrambi al giudizio del gruppo e accentua risposte difensive.',
        perchePuoFallire: [
          {
            attrito: 'Discussione di priorità in sede plenaria',
            segnaleAnticipo: 'Interventi rapidi o tagli netti davanti agli altri.',
            aggiustamento: 'Allinea i 3 punti critici in un 1:1 breve il giorno prima.',
          },
        ],
        metodoConsigliato:
          'Mini-checklist condivisa 24 ore prima della review: "entra ora" vs "prossimo sprint".',
      },
      positivoERisorse: {
        sintesi:
          'Alla base c’è una relazione già solida e un interesse comune per la riuscita del rilascio. La franchezza di Marco riduce i non detti e permette di affrontare il tema in modo concreto.',
        punti: [
          'Storico collaborativo positivo su cui appoggiarsi per un confronto sereno.',
          'Forte senso di responsabilità di Marco verso la stabilità e i tempi di consegna.',
          'La tua attenzione alla qualità percepita completa bene il suo focus tecnico.',
        ],
      },
      bisogniEProspettiva: {
        premessa:
          'Queste sono ipotesi plausibili da verificare direttamente con Marco, non certezze sulle sue intenzioni.',
        ipotesi: [
          {
            bisogno: 'Riduzione del rischio',
            spiegazione:
              'A ridosso del rilascio potrebbe temere regressioni o ritardi a catena su attività già stimate al limite.',
          },
          {
            bisogno: 'Chiarezza sulle priorità',
            spiegazione:
              'Senza una soglia condivisa tra indispensabile e migliorativo, può percepire le rifiniture come lavoro aggiunto in corsa.',
          },
        ],
      },
      opportunitaMiglioramento: {
        sintesi:
          'Trasformare questo attrito in una regola di ingaggio condivisa rende le review più fluide e riduce lo stress da fine sprint per tutto il gruppo.',
        impatti: [
          'Separazione chiara tra correzioni bloccanti per il rilascio e raffinamenti pianificati nello sprint successivo.',
          'Allineamento preventivo 1:1 di 10 minuti prima della review plenaria per evitare sorprese in pubblico.',
        ],
      },
      azioniEDomande: [
        {
          tipo: 'Azione',
          testo: 'Chiedi un confronto breve in 1:1 (15 minuti) fuori dal contesto della review per dividere insieme gli interventi in "subito" e "prossimo sprint".',
          obiettivo: 'Spostare la discussione dalla difesa pubblica alla risoluzione condivisa.',
        },
        {
          tipo: 'Domanda',
          testo: '«Quali rischi o vincoli ti preoccupano di più su questo rilascio?»',
          obiettivo: 'Verificare l’ipotesi della pressione sui tempi e mostrare ascolto reale.',
        },
      ],
      bozzaMessaggio: {
        canaleSuggerito: 'Slack / Teams',
        collaborativa: {
          oggetto: 'Allineamento veloce su priorità UI',
          testo:
            'Ciao Marco, apprezzo molto la tua attenzione a proteggere tempi e stabilità del rilascio. Ieri in review mi sono accorta che stavamo guardando le rifiniture da due angolazioni diverse: ti va di fare 15 minuti tra oggi e domani per capire insieme quali vincoli vedi e dividere gli interventi tra questo sprint e il prossimo?',
        },
        diretta: {
          oggetto: 'Priorità UI e rilascio',
          testo:
            'Ciao Marco, vorrei confrontarmi 15 minuti su quanto emerso ieri in review. Mi piacerebbe capire i vincoli tecnici di questo sprint e fissare con te criteri chiari su quali dettagli UI inserire ora e quali pianificare dopo. Quando sei libero?',
        },
      },
      segnaleSuccesso: {
        indicatore:
          'Nella prossima sprint review design e sviluppo presentano una lista già condivisa di cosa è bloccante e cosa passa allo sprint successivo, senza scambi tesi in pubblico.',
        orizzonte: 'Entro 2 settimane (prossimo sprint)',
      },
    },
    notes: [
      {
        id: 'note-1',
        createdAt: '2026-12-21T16:15:00.000Z',
        text: 'Fatta la call di 15 minuti: ha confermato di essere preoccupato per due bug bloccanti sul backend. Abbiamo concordato una mini-checklist condivisa prima della prossima review.',
      },
    ],
  },
];
