import { parseLetra, BloqueLetra } from "@/lib/parseLetra";

type Props = {
  letra: string;
  fontSize?: number;
};

export default function LetraConAcordes({ letra, fontSize = 16 }: Props) {
  const lineas = parseLetra(letra);

  return (
    <div
      className="bg-white p-6 rounded-xl shadow-sm"
      style={{
        fontFamily: "monospace",
        fontSize: `${fontSize}px`,
        whiteSpace: "pre",
      }}
    >
      {lineas.map((linea, i) => {
        let lineaAcordes = "";
        let lineaTexto = "";

        linea.forEach((b) => {
          if (b.acorde) {
            lineaAcordes += b.acorde;
            lineaTexto += " ".repeat(b.acorde.length);
          } else {
            lineaAcordes += " ".repeat(b.texto.length);
            lineaTexto += b.texto;
          }
        });

        return (
          <div key={i}>
            <div className="text-orange-500 font-semibold">
              {lineaAcordes}
            </div>
            <div>{lineaTexto}</div>
          </div>
        );
      })}
    </div>
  );
}
