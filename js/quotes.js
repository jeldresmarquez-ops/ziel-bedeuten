// Motivations-Sprüche. Ohne Autor = eigener Spruch der App.
import { lang } from './i18n.js';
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

// Englische Fassung – gleiche Reihenfolge wie oben.
export const QUOTES_EN = [
  ['A journey of a thousand miles begins with a single step.', 'Laozi'],
  ['He who has a why to live can bear almost any how.', 'Friedrich Nietzsche'],
  ['It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.', 'Seneca'],
  ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'],
  ['We are what we repeatedly do.', 'after Aristotle'],
  ['Even out of the stones placed in your path, you can build something beautiful.', 'Johann Wolfgang von Goethe'],
  ['If you always do what you can already do, you will always be what you already are.', 'Henry Ford'],
  ['Happiness is not a gift of the gods, but the fruit of an inner attitude.', 'Erich Fromm'],
  ['Small steps every day add up to a long way.'],
  ['You don’t have to be perfect. You just have to start.'],
  ['Discipline is remembering what you really want.'],
  ['Your future self will thank you for today.'],
  ['A goal without a plan is just a wish.', 'Antoine de Saint-Exupéry (attributed)'],
  ['Progress, not perfection.'],
  ['Today is a good day to keep going.'],
  ['Dream big. Start small. But start.'],
  ['Motivation gets you going. Habit gets you there.'],
  ['The best time was yesterday. The second best is now.'],
  ['Only compare yourself to who you were yesterday.'],
  ['When you’re tired, rest – but don’t give up.'],
  ['Patience is bitter, but its fruit is sweet.', 'Jean-Jacques Rousseau'],
  ['Success is the sum of small efforts, repeated day in and day out.'],
  ['You are stronger than you think and closer than you believe.'],
  ['Every tick on your list is a promise you kept to yourself.'],
  ['The journey is the goal – and every step counts.'],
  ['Do it for the person you want to become.'],
  ['Courage is the beginning of action, fortune is its end.', 'Democritus'],
  ['Where there’s a will, there’s a way.', 'Proverb'],
  ['Constant dripping wears away the stone.', 'Proverb'],
  ['Celebrate every small win. It carries you to the next one.'],
  ['Don’t give up. The beginning is always the hardest part.'],
  ['Those who fight may lose. Those who don’t fight have already lost.', 'Bertolt Brecht'],
  ['There is nothing good unless you do it.', 'Erich Kästner'],
  ['Be patient with yourself. Growth takes time.'],
  ['Focus on the next step, not the whole staircase.'],
  ['A year from now you’ll wish you had started today.'],
];
const list = () => lang === 'en' ? QUOTES_EN : QUOTES;

export function quoteOfDay(offset = 0) {
  const d = new Date();
  const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
  const i = ((day + offset) % list().length + list().length) % list().length;
  return list()[i];
}

export function randomQuote() {
  return list()[Math.floor(Math.random() * list().length)];
}
