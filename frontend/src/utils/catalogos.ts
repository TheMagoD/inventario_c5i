import { useMemo } from "react";

// Normaliza texto para comparar sin importar mayúsculas, acentos, espacios
// ni guiones: "fasp mantenimiento" == "FASP-Mantenimiento".
export const normalizarTexto = (valor: unknown) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s_./-]+/g, "");

// Devuelve el valor del catálogo que coincide, o null si no está
export const buscarEnCatalogo = (valor: string, catalogo: readonly string[]) =>
  catalogo.find((op) => normalizarTexto(op) === normalizarTexto(valor)) ?? null;

// Ajusta un valor leído de Excel al catálogo del sistema, para que los
// filtros lo reconozcan: "poa" o "P.O.A." se guardan como "POA".
// Si viene vacío se usa `porDefecto`; si no coincide con ninguna opción se
// respeta lo que escribió el usuario (no se pierde el dato).
export const normalizarOpcion = (
  valor: unknown,
  catalogo: readonly string[],
  porDefecto: string,
) => {
  const texto = String(valor ?? "").trim();
  if (texto === "") return porDefecto;
  return buscarEnCatalogo(texto, catalogo) ?? texto;
};

const obtenerAdquisicion = (item: { adquisicion?: string | null }) =>
  item.adquisicion;

// Opciones para un filtro: las del catálogo más los valores que ya están
// guardados en los registros aunque no estén en el catálogo (p. ej. "FASP"
// a secas, de antes de dividirlo en Mantenimiento y Servicio Integral).
// Así esos registros se pueden filtrar sin tener que modificar la base.
export function useOpcionesConDatos<T>(
  items: T[],
  catalogo: readonly string[],
  obtener: (item: T) => string | null | undefined = obtenerAdquisicion as (
    item: T,
  ) => string | null | undefined,
): string[] {
  return useMemo(() => {
    const extras = new Map<string, string>();

    for (const item of items) {
      const valor = String(obtener(item) ?? "").trim();
      if (!valor) continue;
      if (buscarEnCatalogo(valor, catalogo)) continue;
      const clave = normalizarTexto(valor);
      if (!extras.has(clave)) extras.set(clave, valor);
    }

    return [
      ...catalogo,
      ...[...extras.values()].sort((a, b) => a.localeCompare(b, "es")),
    ];
  }, [items, catalogo, obtener]);
}

// Opciones para un select de edición: el catálogo más el valor que ya tiene
// el registro, para que no se pierda ni obligue a cambiarlo al guardar.
export const opcionesConValorActual = (
  catalogo: readonly string[],
  valorActual?: string | null,
): string[] => {
  const valor = String(valorActual ?? "").trim();
  if (!valor || buscarEnCatalogo(valor, catalogo)) return [...catalogo];
  return [...catalogo, valor];
};
