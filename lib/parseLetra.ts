export type BloqueLetra = {
  acorde: string | null;
  texto: string;
};

export function parseLetra(letra: string): BloqueLetra[][] {
  return letra.split("\n").map((linea) => {
    const bloques: BloqueLetra[] = [];
    const regex = /\[([^\]]+)\]/g;

    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(linea)) !== null) {
      if (match.index > lastIndex) {
        bloques.push({
          acorde: null,
          texto: linea.slice(lastIndex, match.index),
        });
      }

      bloques.push({
        acorde: match[1],
        texto: "",
      });

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < linea.length) {
      bloques.push({
        acorde: null,
        texto: linea.slice(lastIndex),
      });
    }

    return bloques;
  });
}
