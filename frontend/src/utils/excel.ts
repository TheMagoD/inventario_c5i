import { normalizarTexto } from "./catalogos";

// Busca el valor de una columna aceptando varios nombres de encabezado,
// sin importar mayúsculas, acentos ni espacios
// ("Año Adquisición" == "anio_adquisicion").
export const leerColumna = (
  row: Record<string, unknown>,
  ...nombres: string[]
) => {
  const buscados = nombres.map(normalizarTexto);
  for (const key of Object.keys(row)) {
    if (buscados.includes(normalizarTexto(key))) {
      const valor = row[key];
      if (valor !== undefined && valor !== null && String(valor).trim() !== "") {
        return String(valor).trim();
      }
    }
  }
  return "";
};

// Nombres con los que puede venir el número de serie en los Excel
export const COLUMNAS_NUM_SERIE = [
  "Nº Serie",
  "No Serie",
  "N/S",
  "num_serie",
  "numero de serie",
  "número de serie",
  "serie",
];

// Para comparar números de serie entre el Excel y la base
export const normalizarSerie = (valor: unknown) =>
  String(valor ?? "").trim().toLowerCase();
