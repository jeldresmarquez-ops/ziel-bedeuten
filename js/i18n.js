// Sprache der App: Deutsch (Standard) oder Englisch.
// Im Code steht der deutsche Text; t() liefert bei Englisch die Übersetzung aus EN.
// Platzhalter wie {n} werden mit den übergebenen Werten gefüllt.

export let lang = 'de';
export function setLang(l) {
  lang = l === 'en' ? 'en' : 'de';
  document.documentElement.lang = lang;
}

const missing = new Set();
export function t(s, v) {
  let r = s;
  if (lang === 'en') {
    if (s in EN) r = EN[s];
    else if (!missing.has(s)) { missing.add(s); console.warn('[i18n] fehlt:', s); }
  }
  if (v) r = r.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  return r;
}

// Anführungszeichen je nach Sprache
export const quote = s => lang === 'en' ? `“${s}”` : `„${s}“`;

export const MONTHS_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD_SHORT_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WD_SHORT_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const WD_LONG_DE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const WD_LONG_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const months = () => lang === 'en' ? MONTHS_EN : MONTHS_DE;
export const wdShort = () => lang === 'en' ? WD_SHORT_EN : WD_SHORT_DE;
export const wdLong = () => lang === 'en' ? WD_LONG_EN : WD_LONG_DE;

const EN = {
  // Tabs & allgemein
  'Ziele': 'Goals', 'Kalender': 'Calendar', 'Notizen': 'Notes', 'Mehr': 'More', 'Neu': 'New',
  'Schließen': 'Close', 'Löschen': 'Delete', 'Abbrechen': 'Cancel', 'Gespeichert': 'Saved',
  'Änderungen speichern': 'Save changes', 'Notiz (freiwillig)': 'Note (optional)', 'Bis wann?': 'By when?',
  'Heute': 'Today', 'Woche': 'Week', 'Monat': 'Month', 'Leben': 'Life', 'Tag': 'Day', 'Jahr': 'Year',
  'Tipp': 'Tip', 'Ziel': 'Goal',

  // Startbildschirm
  'Wird geladen': 'Loading', 'Los geht’s': 'Let’s go',
  'Fang immer mit dem schwersten Ziel an – danach Schritt für Schritt bis zum leichtesten.': 'Always start with your hardest goal – then work your way down, step by step, to the easiest.',

  // Mehr / Einstellungen
  'Sicherung, Updates & Infos': 'Backup, updates & info',
  'Sprache': 'Language', 'Animationen': 'Animations', 'An': 'On', 'Aus': 'Off',
  'Seitenwechsel, Farbübergänge und Blubber-Balken. Bei „Aus“ ist alles ruhig und ändert sich sofort.': 'Page changes, color fades and bubble bars. With “Off” everything is calm and changes instantly.',
  'Design': 'Design', 'Knöpfe & Akzente': 'Buttons & accents', 'Hintergrund': 'Background', 'App-Icon': 'App icon',
  'Ändert das Icon in der App sofort. Das Symbol auf dem Home-Bildschirm legt das Handy beim Installieren fest – es bleibt, bis die App neu hinzugefügt wird.':
    'Changes the icon inside the app right away. The phone sets the home screen icon when the app is installed – it stays until the app is added again.',
  'Allgemein': 'General',
  'Nach Updates suchen': 'Check for updates', 'Neue Funktionen holen': 'Get new features',
  'Sicherung speichern': 'Save backup', 'Alle Ziele, Termine & Notizen als Datei': 'All goals, events & notes as one file',
  'Sicherung laden': 'Load backup', 'Eine gespeicherte Datei wiederherstellen': 'Restore a saved file',
  'Deine Daten bleiben bei dir': 'Your data stays with you',
  'Alles wird nur auf diesem Handy gespeichert – kein Konto, keine Cloud.': 'Everything is stored only on this phone – no account, no cloud.',
  'Fang immer mit dem schwersten Ziel an – danach wird jedes weitere leichter.': 'Always start with your hardest goal – every goal after that gets easier.',
  'Alle Daten löschen': 'Delete all data',
  'Sicherung laden? Die aktuellen Daten werden ersetzt.': 'Load backup? Your current data will be replaced.',
  'Ja, laden': 'Yes, load', 'Sicherung geladen': 'Backup loaded',
  'Diese Datei ist keine gültige Sicherung': 'This file is not a valid backup',
  'Wirklich ALLES löschen? Das kann nicht rückgängig gemacht werden.': 'Really delete EVERYTHING? This cannot be undone.',
  'Alles löschen': 'Delete everything', 'Alle Daten gelöscht': 'All data deleted',
  'Ziel bedeuten – Sicherung': 'Ziel bedeuten – Backup', 'Sicherung gespeichert': 'Backup saved',
  'Suche nach Updates': 'Checking for updates', 'Du hast die neueste Version': 'You have the latest version',
  'Update verfügbar': 'Update available',
  'Neue Version {a} (du hast {b}). Deine Ziele, Termine und Notizen bleiben erhalten.': 'New version {a} (you have {b}). Your goals, events and notes are kept.',
  'Jetzt aktualisieren': 'Update now', 'Später': 'Later',
  'Keine Verbindung': 'No connection', 'Bitte später nochmal versuchen.': 'Please try again later.',
  'Rosa': 'Pink', 'Lila': 'Purple', 'Blau': 'Blue', 'Türkis': 'Turquoise', 'Grün': 'Green', 'Gold': 'Gold',
  'Orange': 'Orange', 'Rot': 'Red', 'Gelb': 'Yellow',
  'Pflaume': 'Plum', 'Mitternacht': 'Midnight', 'Schwarz': 'Black', 'Wald': 'Forest', 'Mokka': 'Mocha',

  // Ziele
  'Tagesziel': 'Daily goal', 'Wochenziel': 'Weekly goal', 'Monatsziel': 'Monthly goal', 'Lebensziel': 'Life goal', 'Jahresziel': 'Yearly goal',
  'Tagesziele': 'Daily goals', 'Wochenziele': 'Weekly goals', 'Monatsziele': 'Monthly goals', 'Lebensziele': 'Life goals', 'Jahresziele': 'Yearly goals',
  'Noch keine Tagesziele': 'No daily goals yet', 'Noch keine Wochenziele': 'No weekly goals yet',
  'Noch keine Monatsziele': 'No monthly goals yet', 'Noch keine Lebensziele': 'No life goals yet', 'Noch keine Jahresziele': 'No yearly goals yet',
  'seit gestern offen': 'open since yesterday', 'seit {n} Tagen offen': 'open for {n} days',
  'Erreicht': 'Achieved', 'Erreicht am {d}': 'Achieved on {d}', 'von {n}': 'from {n}',
  'Noch {n} {u}': '{n} {u} to go', 'Wert erreicht – abhaken': 'Target reached – tick it off',
  '{a} von {b} Schritten': '{a} of {b} steps', 'bis {d}': 'by {d}', 'noch {n} Tage': '{n} days left',
  'heute': 'today', 'diese Woche': 'this week', 'diesen Monat': 'this month', 'im Leben': 'in life', 'dieses Jahr': 'this year', 'dein Leben': 'your life',
  'Meine Ziele': 'My goals', 'Familie': 'Family', 'Nächstes Ziel': 'Next goal',
  'Alles geschafft': 'All done', 'Noch frei': 'Nothing yet', 'Stark gemacht': 'Well done',
  'Tippe auf + für ein Ziel': 'Tap + to add a goal',
  'Noch {n} offen {l}': '{n} still open {l}', 'Alles erreicht {l}': 'Everything achieved {l}', 'Keine Ziele {l}': 'No goals {l}',
  'Tippen für den nächsten Spruch': 'Tap for the next quote',
  'Checkliste': 'Checklist', 'Erledigt': 'Done', 'Abhaken': 'Tick off',
  'Alles erledigt': 'All done', 'Für {x} ist alles abgehakt.': 'Everything is ticked off for {x}.',
  'Tippe unten auf das Plus.': 'Tap the plus below.',
  'Tipp: Fang mit dem schwersten Ziel an – danach wird es immer leichter.': 'Tip: Start with your hardest goal – after that it only gets easier.',
  'Ziel erreicht': 'Goal achieved',
  'Neues Ziel': 'New goal', 'Ziel bearbeiten': 'Edit goal', 'Was ist dein Ziel?': 'What is your goal?',
  'z. B. 1.000 € sparen': 'e.g. save €1,000',
  'Ein Tagesziel – bis heute Abend.': 'A daily goal – until tonight.',
  'Ein Wochenziel – bis Sonntag.': 'A weekly goal – until Sunday.',
  'Ein Monatsziel – bis Monatsende.': 'A monthly goal – until the end of the month.',
  'Ein Jahresziel – bis Silvester.': 'A yearly goal – until New Year’s Eve.',
  'Ein Lebensziel – ohne Frist, in deinem Tempo.': 'A life goal – no deadline, at your own pace.',
  'Symbol': 'Icon', 'Art': 'Type', 'Mit Zahl': 'With number', 'Mit Schritten': 'With steps',
  'Zielwert': 'Target', 'Einheit': 'Unit', 'Aktueller Stand': 'Current value', 'Schritte': 'Steps',
  'Entfernen': 'Remove', 'Neuer Schritt': 'New step', 'Schritt hinzufügen': 'Add step',
  'Warum ist es dir wichtig?': 'Why does it matter to you?',
  'Ziel speichern': 'Save goal', 'Wieder als offen markieren': 'Mark as open again', 'Als erreicht abhaken': 'Tick off as achieved',
  'Ziel löschen': 'Delete goal', 'Bitte gib deinem Ziel einen Namen': 'Please give your goal a name',
  'Ziel gespeichert': 'Goal saved', '{x} wirklich löschen?': 'Really delete {x}?', 'Ziel gelöscht': 'Goal deleted',

  // Familie
  '{n} hat dir ein Ziel geschickt': '{n} sent you a goal', 'Neues Ziel erhalten': 'New goal received',
  'Zu meinen Zielen hinzufügen': 'Add to my goals', 'Nicht jetzt': 'Not now', 'Ziel hinzugefügt': 'Goal added',
  'Schick jemandem ein Ziel – zum Beispiel ein Tagesziel für dein Kind. Es kommt als Nachricht an und wird mit einem Tippen übernommen.':
    'Send someone a goal – for example a daily goal for your child. It arrives as a message and is added with one tap.',
  'Ziel verschicken': 'Send a goal', 'Per WhatsApp, SMS oder Mail': 'Via WhatsApp, SMS or email',
  'Erhaltenes Ziel einfügen': 'Paste a received goal', 'Nachricht kopieren und hier einfügen': 'Copy the message and paste it here',
  'Dein Name': 'Your name', 'z. B. Mama': 'e.g. Mom', 'Welches Ziel?': 'Which goal?',
  'z. B. Zimmer aufräumen': 'e.g. Tidy your room', 'z. B. Du schaffst das!': 'e.g. You can do it!',
  'Verschicken': 'Send', 'Bitte schreib ein Ziel rein': 'Please enter a goal', 'Jemand': 'Someone',
  '{f} hat dir ein {h} geschickt: {t}\n\nÖffne den Link oder kopiere diese Nachricht und füge sie in „Ziel bedeuten“ unter Familie ein:\n{l}':
    '{f} sent you a {h}: {t}\n\nOpen the link, or copy this message and paste it into “Ziel bedeuten” under Family:\n{l}',
  'Ziel verschickt': 'Goal sent', 'Nachricht kopiert': 'Message copied',
  'Jetzt in WhatsApp einfügen und senden.': 'Now paste it into WhatsApp and send it.', 'Teilen nicht möglich': 'Sharing is not possible',
  'Ziel einfügen': 'Paste a goal', 'Erhaltene Nachricht': 'Received message',
  'Nachricht hier einfügen (lange drücken → Einfügen)': 'Paste the message here (long-press → Paste)',
  'Ziel übernehmen': 'Add goal', 'Kein Ziel gefunden': 'No goal found', 'Bitte die ganze Nachricht einfügen.': 'Please paste the whole message.',

  // Kalender
  'Deine wichtigen Termine im Blick': 'Your important events at a glance', 'Wochenplan': 'Week plan',
  'Vorheriger Monat': 'Previous month', 'Nächster Monat': 'Next month',
  'Vorherige Woche': 'Previous week', 'Nächste Woche': 'Next week',
  'Termin hinzufügen': 'Add event', 'Ziel fällig': 'Goal due', '{t} Uhr': '{t}', 'Ganztägig': 'All day',
  'Keine Termine an diesem Tag.': 'No events on this day.', 'KW {n}': 'Week {n}',
  'Neuer Termin': 'New event', 'Termin bearbeiten': 'Edit event', 'Was steht an?': 'What’s coming up?',
  'z. B. Arzttermin': 'e.g. Doctor’s appointment', 'Datum': 'Date', 'Uhrzeit (freiwillig)': 'Time (optional)',
  'Farbe': 'Color', 'Ort, Details …': 'Place, details …', 'Termin speichern': 'Save event', 'Termin löschen': 'Delete event',
  'Bitte gib dem Termin einen Namen': 'Please give the event a name', 'Termin eingetragen': 'Event added',
  '{x} löschen?': 'Delete {x}?', 'Termin gelöscht': 'Event deleted',

  // Notizen
  'Gedanken, Ideen & Pläne festhalten': 'Capture thoughts, ideas & plans', 'Notizen durchsuchen': 'Search notes',
  'Leer': 'Empty', 'Nichts gefunden': 'Nothing found', 'Noch keine Notizen': 'No notes yet',
  'Versuch ein anderes Wort.': 'Try another word.', 'Tippe unten auf das Plus für deine erste Notiz.': 'Tap the plus below for your first note.',
  'Fertig': 'Done', 'Titel': 'Title', 'Schreib etwas …': 'Write something …',
  'Lösen': 'Unpin', 'Anheften': 'Pin', 'Wird automatisch gespeichert': 'Saved automatically',
  'Angeheftet': 'Pinned', 'Nicht mehr angeheftet': 'Unpinned',
  'Notiz wirklich löschen?': 'Really delete this note?', 'Notiz gelöscht': 'Note deleted',
  // Version 1.6
  'Statistik': 'Statistics',
  'Tage in Folge': 'Days in a row',
  'Beste Serie': 'Best streak',
  'Erreicht im Monat': 'Achieved this month',
  '{a} von {b} Tagen mit mindestens einem erreichten Ziel.': '{a} of {b} days with at least one goal achieved.',
  'Nach Zeitraum': 'By timeframe',
  'Dein stärkster Tag': 'Your strongest day',
  'Noch keine erreichten Ziele in diesem Monat.': 'No goals achieved this month yet.',
  'Serie, erreichte Ziele & dein stärkster Tag': 'Streak, achieved goals & your strongest day',
  'täglich': 'daily',
  'wöchentlich': 'weekly',
  'monatlich': 'monthly',
  'jährlich': 'yearly',
  'Jeden Tag': 'Every day',
  'Jede Woche': 'Every week',
  'Jeden Monat': 'Every month',
  'Jedes Jahr': 'Every year',
  'Wiederholen': 'Repeat',
  'Einmalig': 'Once',
  'Das Ziel kommt nach Ablauf automatisch wieder – frisch und offen.': 'When the period ends, the goal comes back automatically – fresh and open.',
  'Das Ziel gilt nur dieses eine Mal.': 'The goal applies just this once.',
  'Schnell-Knopf auf der Karte': 'Quick button on the card',
  'So viel kommt mit einem Tipp auf den Plus-Knopf der Karte dazu. Leer lassen = automatisch.': 'This much is added with one tap on the card’s plus button. Leave empty = automatic.',
  'Ziel an den Punkten links festhalten und hoch- oder runterschieben.': 'Hold a goal by the dots on the left and slide it up or down.',
  'Verschieben': 'Move',
  'In Handy-Kalender übernehmen': 'Add to phone calendar',
  'Dein Handy erinnert dich dann – 30 Minuten vorher, bei ganztägigen Terminen um 9 Uhr.': 'Your phone will remind you – 30 minutes before, or at 9 am for all-day events.',
  'Kalender-Datei geladen': 'Calendar file downloaded',
  'Tippe sie an, um den Termin in deinen Kalender zu übernehmen.': 'Tap it to add the event to your calendar.',
  // Version 1.8 – Erinnerung
  'Erinnerung': 'Reminder',
  'Aus – tippen zum Einrichten': 'Off – tap to set up',
  'Mo – Fr um {z} Uhr': 'Mon – Fri at {z}',
  'Jeden Tag um {z} Uhr': 'Every day at {z}',
  'Ziel bedeuten – Schau auf deine Ziele': 'Ziel bedeuten – check your goals',
  'Was steht heute noch offen? Ein kleiner Schritt reicht.': 'What is still open today? One small step is enough.',
  'Dein Handy erinnert dich jeden Tag zur gewählten Zeit an deine Ziele – auch wenn die App geschlossen ist.': 'Your phone reminds you of your goals at the chosen time – even when the app is closed.',
  'Uhrzeit': 'Time',
  'Wann?': 'When?',
  'Nur Mo – Fr': 'Mon – Fri only',
  'In Handy-Kalender eintragen': 'Add to phone calendar',
  'Danach im Kalender auf „Hinzufügen“ tippen. Zum Ändern: den Termin „Ziel bedeuten“ im Kalender löschen und hier neu eintragen.': 'Then tap “Add” in your calendar. To change it: delete the “Ziel bedeuten” event in your calendar and add it again here.',
  'Erinnerung in der App ausschalten': 'Turn off reminder in the app',
  'Erinnerung ausgeschaltet': 'Reminder turned off',
  'Den Termin im Handy-Kalender bitte dort löschen.': 'Please delete the event in your phone calendar there.',
  'Noch {n} Tagesziele offen': '{n} daily goals still open',
  'Noch 1 Tagesziel offen': '1 daily goal still open',
  'Ein kleiner Schritt reicht für heute.': 'One small step is enough for today.',
};
