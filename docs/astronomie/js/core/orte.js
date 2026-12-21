// Standorte der Module. Breite/Länge in Grad (Nord/Ost positiv), Höhe in m.
// zeitzone = Ortszeit für die Anzeige „dort ist es …“; gerechnet wird immer in UTC.
export const ORTE = [
  { id: 'suhl', name: 'Suhl', lat: 50.61, lon: 10.69, hoehe: 450, zeitzone: 'Europe/Berlin' },
  { id: 'aequator', name: 'Äquator', lat: 0, lon: 10.69, hoehe: 0, zeitzone: 'Africa/Libreville' },
  { id: 'nordkap', name: 'Nordkap', lat: 71.17, lon: 25.78, hoehe: 300, zeitzone: 'Europe/Oslo' },
  { id: 'sydney', name: 'Sydney', lat: -33.87, lon: 151.21, hoehe: 0, zeitzone: 'Australia/Sydney' },
];

export function ort(id) {
  const o = ORTE.find((x) => x.id === id);
  if (!o) throw new Error(`Unbekannter Ort: ${id}`);
  return o;
}
