// Motivations-Sprüche. Ohne Autor = eigener Spruch der App.
export const QUOTES = [
  ['Jeder große Weg beginnt mit einem einzigen Schritt.', 'Laozi'],
  ['Wer ein Warum zum Leben hat, erträgt fast jedes Wie.', 'Friedrich Nietzsche'],
  ['Nicht weil es schwer ist, wagen wir es nicht – weil wir es nicht wagen, ist es schwer.', 'Seneca'],
  ['Es ist nicht wichtig, wie langsam du gehst, solange du nicht stehen bleibst.', 'Konfuzius'],
  ['Wir sind, was wir wiederholt tun.', 'nach Aristoteles'],
  ['Auch aus Steinen, die einem in den Weg gelegt werden, kann man Schönes bauen.', 'Johann Wolfgang von Goethe'],
  ['Wer immer tut, was er schon kann, bleibt immer das, was er schon ist.', 'Henry Ford'],
  ['Glück ist kein Geschenk der Götter, sondern die Frucht innerer Einstellung.', 'Erich Fromm'],
  ['Kleine Schritte jeden Tag ergeben am Ende einen großen Weg.'],
  ['Du musst nicht perfekt sein. Du musst nur anfangen.'],
  ['Disziplin ist, sich daran zu erinnern, was du wirklich willst.'],
  ['Dein zukünftiges Ich wird dir für heute danken.'],
  ['Ein Ziel ohne Plan ist nur ein Wunsch.', 'Antoine de Saint-Exupéry (zugeschrieben)'],
  ['Fortschritt, nicht Perfektion.'],
  ['Heute ist ein guter Tag, um weiterzumachen.'],
  ['Träume groß. Fang klein an. Aber fang an.'],
  ['Motivation bringt dich in Gang. Gewohnheit bringt dich ans Ziel.'],
  ['Der beste Zeitpunkt war gestern. Der zweitbeste ist jetzt.'],
  ['Vergleiche dich nur mit dem, der du gestern warst.'],
  ['Wenn du müde bist, ruh dich aus – aber gib nicht auf.'],
  ['Geduld ist bitter, aber ihre Frucht ist süß.', 'Jean-Jacques Rousseau'],
  ['Erfolg ist die Summe kleiner Anstrengungen, die Tag für Tag wiederholt werden.'],
  ['Du bist stärker, als du denkst, und näher, als du glaubst.'],
  ['Jeder Haken auf deiner Liste ist ein Versprechen, das du dir selbst gehalten hast.'],
  ['Der Weg ist das Ziel – und jeder Schritt zählt.'],
  ['Mach es für die Person, die du werden willst.'],
  ['Mut steht am Anfang des Handelns, Glück am Ende.', 'Demokrit'],
  ['Wo ein Wille ist, ist auch ein Weg.', 'Sprichwort'],
  ['Steter Tropfen höhlt den Stein.', 'Sprichwort'],
  ['Feiere jeden kleinen Sieg. Er bringt dich zum nächsten.'],
  ['Nicht aufgeben. Der Anfang ist immer das Schwerste.'],
  ['Wer kämpft, kann verlieren. Wer nicht kämpft, hat schon verloren.', 'Bertolt Brecht'],
  ['Es gibt nichts Gutes, außer man tut es.', 'Erich Kästner'],
  ['Sei geduldig mit dir. Wachstum braucht Zeit.'],
  ['Konzentrier dich auf den nächsten Schritt, nicht auf die ganze Treppe.'],
  ['Ein Jahr von heute wirst du dir wünschen, heute angefangen zu haben.'],
];

export const CELEBRATE = [
  'Geschafft! 🎉', 'Ziel erreicht! 🏆', 'Stark gemacht! 💪', 'Wie ein Champion! 👑',
  'Du hast es durchgezogen! 🔥', 'Wieder ein Haken mehr! ✅',
];

export function quoteOfDay(offset = 0) {
  const d = new Date();
  const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
  const i = ((day + offset) % QUOTES.length + QUOTES.length) % QUOTES.length;
  return QUOTES[i];
}

export function randomQuote() {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}
