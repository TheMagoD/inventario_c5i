// Pasa "Modelo: X / Marca: Y" que estaba escrito en las observaciones de las
// unidades de almacenamiento a los campos nuevos `marca` y `modelo`.
// En observaciones queda solo el resto del texto (p. ej. los N/S).
//
// Vista previa (no modifica nada):  pnpm exec tsx scripts/migrar-marca-modelo-almacenamiento.ts
// Aplicar cambios:                  pnpm exec tsx scripts/migrar-marca-modelo-almacenamiento.ts --aplicar
import dotenv from "dotenv";
import mongoose from "mongoose";
import UnidadAlmacenamiento from "../src/models/unidad_almacenamiento.ts";

dotenv.config();

const aplicar = process.argv.includes("--aplicar");

// Toma el valor de "Etiqueta:" hasta el siguiente "/", "N/S:", otra etiqueta o el final
const extraer = (texto: string, etiqueta: string) => {
  const regex = new RegExp(
    `${etiqueta}:\\s*(.+?)\\s*(?=\\/|N\\/S:|Modelo:|Marca:|$)`,
    "i",
  );
  const valor = texto.match(regex)?.[1]?.trim() ?? "";
  return { valor, resto: valor ? texto.replace(regex, "") : texto };
};

const limpiar = (texto: string) =>
  texto
    .replace(/^[\s/,;]+/, "")
    .replace(/(\s*\/\s*)+(?=N\/S:)/gi, " ")
    .replace(/\s*\/(\s*\/)+\s*/g, " / ")
    .replace(/\s+/g, " ")
    .replace(/[\s/,;]+$/, "")
    .trim();

await mongoose.connect(process.env.MONGO_URI!);

const unidades = await UnidadAlmacenamiento.find({
  observaciones: { $regex: /(Marca|Modelo):/i },
});

let cambios = 0;
let omitidas = 0;

for (const unidad of unidades) {
  const original = unidad.observaciones ?? "";
  const marca = extraer(original, "Marca");
  const modelo = extraer(marca.resto, "Modelo");
  const observaciones = limpiar(modelo.resto);

  // No se pisa una marca/modelo que ya se haya capturado en el campo nuevo
  const marcaNueva = unidad.marca || marca.valor;
  const modeloNuevo = unidad.modelo || modelo.valor;

  if (marcaNueva === (unidad.marca ?? "") && modeloNuevo === (unidad.modelo ?? "")) {
    omitidas++;
    continue;
  }

  cambios++;
  console.log(`\n${unidad.tipo} ${unidad.capacidad} (${unidad._id})`);
  console.log(`  antes: ${original}`);
  console.log(`  marca: "${marcaNueva}" | modelo: "${modeloNuevo}"`);
  console.log(`  observaciones: "${observaciones}"`);

  if (aplicar) {
    await UnidadAlmacenamiento.updateOne(
      { _id: unidad._id },
      { $set: { marca: marcaNueva, modelo: modeloNuevo, observaciones } },
    );
  }
}

console.log(
  `\n${cambios} registro(s) ${aplicar ? "actualizados" : "por actualizar"}, ${omitidas} ya tenían marca/modelo.`,
);
if (!aplicar && cambios > 0) {
  console.log("Vista previa: no se modificó nada. Ejecuta con --aplicar para guardar.");
}

await mongoose.disconnect();
