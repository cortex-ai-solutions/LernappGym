// Zeit: intern immer UTC (Date). Eingabe und Anzeige in deutscher Zeit bzw. in der Ortszeit eines Standorts.
export const ZEITZONE = 'Europe/Berlin';

const formate = new Map();
function format(tz, optionen) {
  const schluessel = tz + JSON.stringify(optionen);
  if (!formate.has(schluessel)) formate.set(schluessel, new Intl.DateTimeFormat('de-DE', { timeZone: tz, ...optionen }));
  return formate.get(schluessel);
}

// Wanduhr-Zeit in einer Zeitzone als Zahlen
export function wanduhr(date, tz = ZEITZONE) {
  const p = {};
  for (const { type, value } of format(tz, { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(date)) p[type] = value;
  return { jahr: +p.year, monat: +p.month, tag: +p.day, stunde: +p.hour, minute: +p.minute, sekunde: +p.second };
}

// Abstand der Zeitzone zu UTC in Minuten (Sommerzeit in Berlin: +120)
export function versatzMinuten(date, tz = ZEITZONE) {
  const w = wanduhr(date, tz);
  const ganzeSekunde = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((Date.UTC(w.jahr, w.monat - 1, w.tag, w.stunde, w.minute, w.sekunde) - ganzeSekunde) / 60000);
}

// Kalendertag + Minuten seit Mitternacht in einer Zeitzone → Date (UTC).
// Zwei Durchgänge, damit auch die Tage der Zeitumstellung stimmen.
export function ortszeit(jahr, monat, tag, minuten = 0, tz = ZEITZONE) {
  const naiv = Date.UTC(jahr, monat - 1, tag, 0, minuten);
  let d = new Date(naiv - versatzMinuten(new Date(naiv), tz) * 60000);
  d = new Date(naiv - versatzMinuten(d, tz) * 60000);
  return d;
}

export function uhrzeit(date, tz = ZEITZONE) {
  return format(tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
}

export function datumText(date, tz = ZEITZONE) {
  return format(tz, { day: 'numeric', month: 'long' }).format(date);
}

export function minutenAmTag(date, tz = ZEITZONE) {
  const w = wanduhr(date, tz);
  return w.stunde * 60 + w.minute;
}

// „7 h 58 min“
export function dauerText(stunden) {
  const min = Math.round(stunden * 60);
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}
