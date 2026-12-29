const notasIngles = [
  "C", "C#", "D", "D#", "E",
  "F", "F#", "G", "G#", "A", "A#", "B",
];

const notaAIngles: Record<string, string> = {
  // English notation
  C: "C",
  "C#": "C#",
  DB: "C#",
  D: "D",
  "D#": "D#",
  EB: "D#",
  E: "E",
  FB: "E",
  F: "F",
  "F#": "F#",
  GB: "F#",
  G: "G",
  "G#": "G#",
  AB: "G#",
  A: "A",
  "A#": "A#",
  BB: "A#",
  B: "B",
  H: "B",
  CB: "B",
  // Latin notation
  DO: "C",
  "DO#": "C#",
  REB: "C#",
  RE: "D",
  "RE#": "D#",
  MIB: "D#",
  MI: "E",
  FA: "F",
  "FA#": "F#",
  SOLB: "F#",
  SOL: "G",
  "SOL#": "G#",
  LAB: "G#",
  LA: "A",
  "LA#": "A#",
  SIB: "A#",
  SI: "B",
};

const raicesOrdenadas = Object.keys(notaAIngles).sort((a, b) => b.length - a.length);

export function transponerAcorde(acorde: string, tono: number): string {
  // Split root note and suffix (m, 7, sus4, etc.) using the longest valid root
  const acordeUpper = acorde.toUpperCase();
  const raiz = raicesOrdenadas.find(r => acordeUpper.startsWith(r));
  if (!raiz) return acorde;

  const sufijo = acorde.slice(raiz.length);
  const notaBase = notaAIngles[raiz];
  if (!notaBase) return acorde;

  const index = notasIngles.indexOf(notaBase);
  if (index === -1) return acorde;

  const nuevaNota = notasIngles[(index + tono + notasIngles.length) % notasIngles.length];
  return nuevaNota + sufijo;
}

export function transponerLetra(letra: string, tono: number): string {
  return letra.replace(/\[([^\]]+)\]/g, (_, acorde) => {
    return `[${transponerAcorde(acorde, tono)}]`;
  });
}
