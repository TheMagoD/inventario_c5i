// TEMPORAL: sirve para corregir los registros que se cargaron con "FASP" a
// secas, ahora que la adquisición se divide en Mantenimiento y Servicio
// Integral. Busca los números de serie del Excel entre los registros de la
// categoría y SOLO cambia el campo `adquisicion`: no toca ubicación, estado,
// área ni ningún otro dato. Cuando ya no haga falta, se puede quitar este
// componente y el botón de cada página.
import React, { useRef, useState } from "react";
import { AlertCircle, Wrench, X } from "lucide-react";
import * as XLSX from "xlsx";
import { ADQUISICION_OPCIONES } from "../../types/inventario";
import { COLUMNAS_NUM_SERIE, leerColumna, normalizarSerie } from "../../utils/excel";

const OPCIONES_FASP = ADQUISICION_OPCIONES.filter((op) =>
  op.toLowerCase().startsWith("fasp"),
);

interface ItemCorregible {
  _id: string;
  num_serie?: string;
  adquisicion?: string;
}

interface CorregirAdquisicionExcelProps {
  items: ItemCorregible[];
  // Cada categoría tiene su propia ruta de actualización
  urlActualizar: (item: ItemCorregible) => string;
  token: string | null;
  onSuccess: (mensaje: string) => void;
  onError: (mensaje: string) => void;
  // Cuántas actualizaciones en paralelo. Debe ser 1 cuando todos los
  // registros viven dentro de un mismo documento (categorías dinámicas),
  // porque si no las peticiones simultáneas se pisan entre ellas.
  concurrencia?: number;
}

interface Propuesta {
  archivo: string;
  destino: string;
  porCambiar: ItemCorregible[];
  yaCorrectos: number;
  noEncontrados: number;
  // Cuántos registros por cada valor actual, p. ej. { FASP: 120, "N/A": 3 }
  desglose: Record<string, number>;
}

export const CorregirAdquisicionExcel: React.FC<CorregirAdquisicionExcelProps> = ({
  items,
  urlActualizar,
  token,
  onSuccess,
  onError,
  concurrencia = 8,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [propuesta, setPropuesta] = useState<Propuesta | null>(null);
  const [destino, setDestino] = useState<string>(OPCIONES_FASP[0]);
  const [progreso, setProgreso] = useState<number | null>(null);

  // "Camaras Mant2025" -> Mantenimiento, "Camaras Integral2025" -> Servicio Integral
  const detectarDestino = (nombreArchivo: string) => {
    const nombre = nombreArchivo.toLowerCase();
    if (nombre.includes("integral")) {
      return OPCIONES_FASP.find((op) => op.toLowerCase().includes("integral"));
    }
    if (nombre.includes("mant")) {
      return OPCIONES_FASP.find((op) => op.toLowerCase().includes("mant"));
    }
    return undefined;
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(worksheet);

        const series = new Set<string>();
        for (const row of rows) {
          const serie = leerColumna(row, ...COLUMNAS_NUM_SERIE);
          if (serie) series.add(normalizarSerie(serie));
        }

        if (series.size === 0) {
          onError(
            "No se encontró la columna de número de serie en el Excel (Nº Serie, N/S o num_serie).",
          );
          return;
        }

        const detectado = detectarDestino(file.name) ?? destino;
        setDestino(detectado);

        const encontrados = items.filter(
          (item) => item.num_serie && series.has(normalizarSerie(item.num_serie)),
        );
        const porCambiar = encontrados.filter(
          (item) => (item.adquisicion ?? "") !== detectado,
        );

        const desglose: Record<string, number> = {};
        for (const item of porCambiar) {
          const actual = item.adquisicion?.trim() || "(vacío)";
          desglose[actual] = (desglose[actual] ?? 0) + 1;
        }

        setPropuesta({
          archivo: file.name,
          destino: detectado,
          porCambiar,
          yaCorrectos: encontrados.length - porCambiar.length,
          noEncontrados: series.size - encontrados.length,
          desglose,
        });
      } catch {
        onError("Error al leer el archivo Excel. Revisa que el formato sea válido.");
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const aplicar = async () => {
    if (!propuesta) return;

    const pendientes = [...propuesta.porCambiar];
    let actualizados = 0;
    let fallidos = 0;
    setProgreso(0);

    // En tandas para no saturar el servidor con cientos de peticiones
    const trabajador = async () => {
      while (pendientes.length > 0) {
        const item = pendientes.shift();
        if (!item) break;
        try {
          const res = await fetch(urlActualizar(item), {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            // Solo se envía la adquisición: lo demás queda intacto
            body: JSON.stringify({ adquisicion: destino }),
          });
          if (res.ok) actualizados++;
          else fallidos++;
        } catch {
          fallidos++;
        }
        setProgreso(actualizados + fallidos);
      }
    };

    await Promise.all(
      Array.from({ length: Math.max(1, concurrencia) }, trabajador),
    );

    setProgreso(null);
    setPropuesta(null);

    if (fallidos > 0) {
      onError(`Corrección terminada con errores: ${actualizados} actualizados, ${fallidos} fallidos.`);
    } else {
      onSuccess(`Corrección aplicada: ${actualizados} registro(s) pasaron a "${destino}".`);
    }
  };

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFile}
        accept=".xlsx, .xls"
        className="hidden"
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
        title="Corrige solo el campo Adquisición de los registros que estén en el Excel"
      >
        <Wrench className="w-4 h-4 text-amber-200" />
        Corregir adquisición (temporal)
      </button>

      {propuesta && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-amber-100 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <h2 className="text-base font-bold text-slate-800">
                Confirmar corrección
              </h2>
              <button
                onClick={() => setPropuesta(null)}
                disabled={progreso !== null}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-slate-500">
              Archivo: <span className="font-semibold text-slate-700">{propuesta.archivo}</span>
            </p>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Cambiar adquisición a:
              </label>
              <select
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                disabled={progreso !== null}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-amber-600 cursor-pointer"
              >
                {OPCIONES_FASP.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
              {destino !== propuesta.destino && (
                <p className="mt-1 text-amber-600">
                  Vuelve a cargar el archivo para recalcular con esta opción.
                </p>
              )}
            </div>

            <div className="bg-slate-50 rounded-xl p-3 space-y-1 text-slate-600">
              <p>
                Se cambiarán{" "}
                <span className="font-bold text-slate-800">
                  {propuesta.porCambiar.length}
                </span>{" "}
                registro(s):
              </p>
              <ul className="pl-4 list-disc">
                {Object.entries(propuesta.desglose).map(([actual, total]) => (
                  <li key={actual}>
                    {actual} → {propuesta.destino}: <span className="font-semibold">{total}</span>
                  </li>
                ))}
              </ul>
              <p className="pt-1 text-[11px] text-slate-400">
                {propuesta.yaCorrectos} ya estaban correctos · {propuesta.noEncontrados}{" "}
                serie(s) del Excel no existen en esta categoría
              </p>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>Solo se modifica la adquisición. Ubicación, estado y los demás datos no se tocan.</span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPropuesta(null)}
                disabled={progreso !== null}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={aplicar}
                disabled={progreso !== null || propuesta.porCambiar.length === 0 || destino !== propuesta.destino}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {progreso !== null
                  ? `Aplicando ${progreso}/${propuesta.porCambiar.length}...`
                  : "Aplicar corrección"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
