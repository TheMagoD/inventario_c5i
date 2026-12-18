import { useMemo } from "react";

export interface MarcaOpcion {
  valor: string; // clave normalizada (minúsculas), se usa como value del filtro
  etiqueta: string; // cómo se muestra la marca en el filtro
  total: number; // cuántos registros tienen esa marca
}

// "  HikVision " y "hikvision" se consideran la misma marca
export const normalizarMarca = (marca: unknown) =>
  String(marca ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

const obtenerMarcaPorDefecto = (item: { marca?: string | null }) => item.marca;

// Arma las opciones del filtro de marca a partir de los registros ya
// cargados en la página (sin peticiones extra al servidor). Se recalcula
// solo cuando cambia la lista, así que una marca nueva aparece en cuanto
// se guarda un registro con ella.
// Si la misma marca está escrita de varias formas, se muestra la más usada.
export function useMarcasOpciones<T>(
  items: T[],
  obtenerMarca: (item: T) => string | null | undefined = obtenerMarcaPorDefecto as (
    item: T,
  ) => string | null | undefined,
): MarcaOpcion[] {
  return useMemo(() => {
    const grupos = new Map<string, { total: number; variantes: Map<string, number> }>();

    for (const item of items) {
      const original = String(obtenerMarca(item) ?? "").trim().replace(/\s+/g, " ");
      if (!original) continue;

      const clave = original.toLowerCase();
      let grupo = grupos.get(clave);
      if (!grupo) {
        grupo = { total: 0, variantes: new Map() };
        grupos.set(clave, grupo);
      }
      grupo.total++;
      grupo.variantes.set(original, (grupo.variantes.get(original) ?? 0) + 1);
    }

    const opciones: MarcaOpcion[] = [];
    for (const [valor, { total, variantes }] of grupos) {
      let etiqueta = "";
      let maximo = 0;
      for (const [variante, cuenta] of variantes) {
        if (cuenta > maximo) {
          etiqueta = variante;
          maximo = cuenta;
        }
      }
      opciones.push({ valor, etiqueta, total });
    }

    return opciones.sort((a, b) =>
      a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" }),
    );
  }, [items, obtenerMarca]);
}
