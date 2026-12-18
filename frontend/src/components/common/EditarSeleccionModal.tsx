// Edición en bloque de los registros seleccionados en la tabla.
// Permite cambiar el área (y su ubicación por coordenadas) y, solo en las
// categorías que lo activan con `permitirColor` (cámaras), el color.
// Ningún otro dato se toca.
// Antes de aplicar avisa qué información se perdería (por ejemplo las
// coordenadas de los que están en Exterior) y exige confirmarlo.
import React, { useState } from "react";
import { AlertCircle, AlertTriangle, PencilLine, X } from "lucide-react";
import { AREAS_OPCIONES, COLORES_CAMARA_OPCIONES } from "../../types/inventario";
import { CoordinateInput } from "./CoordinateInput";
import { NotaInput } from "./NotaInput";
import { ColorCamaraDot } from "../inventory/ColorCamaraDot";

const SIN_CAMBIO = "";
// Valor especial para quitar el color a los registros seleccionados
const QUITAR_COLOR = "__quitar__";

interface ItemSeleccionable {
  _id: string;
  num_serie?: string;
  area?: string;
  ubicacion?: string;
  observaciones?: string;
  estado?: string;
}

interface EditarSeleccionModalProps {
  items: ItemSeleccionable[];
  // Cada categoría tiene su propia ruta de actualización
  urlActualizar: (item: ItemSeleccionable) => string;
  token: string | null;
  onClose: () => void;
  onSuccess: (mensaje: string) => void;
  onError: (mensaje: string) => void;
  // Debe ser 1 cuando los registros viven dentro de un mismo documento
  // (categorías dinámicas), para que las peticiones no se pisen entre ellas.
  concurrencia?: number;
  // Muestra el selector de color (solo aplica a cámaras)
  permitirColor?: boolean;
}

// Lista los primeros números de serie, para que se vea de cuáles se habla
const listarSeries = (items: ItemSeleccionable[], max = 6) => {
  const series = items.map((i) => i.num_serie || i._id);
  return series.slice(0, max).join(", ") + (series.length > max ? ", …" : "");
};

export const EditarSeleccionModal: React.FC<EditarSeleccionModalProps> = ({
  items,
  urlActualizar,
  token,
  onClose,
  onSuccess,
  onError,
  concurrencia = 8,
  permitirColor = false,
}) => {
  const [area, setArea] = useState(SIN_CAMBIO);
  const [color, setColor] = useState(SIN_CAMBIO);
  const [ubicacion, setUbicacion] = useState("");
  // Nota libre para las áreas que no llevan coordenadas
  const [nota, setNota] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const [progreso, setProgreso] = useState<number | null>(null);

  // Registros que hoy tienen coordenadas guardadas
  const conCoordenadas = items.filter(
    (i) => i.ubicacion && i.ubicacion.trim() !== "" && i.ubicacion.trim() !== "N/A",
  );
  const cambiaASalirDeExterior = Boolean(area) && area !== "Exterior";
  const cambiaAExterior = area === "Exterior";

  // Avisos de información que se perdería.
  // Al salir de Exterior las coordenadas se borran (un registro en Almacén no
  // lleva GPS), así que primero hay que confirmarlo.
  const avisos: string[] = [];
  if (cambiaAExterior && conCoordenadas.length > 0) {
    avisos.push(
      `${conCoordenadas.length} de los ${items.length} registros ya tienen coordenadas guardadas y serán reemplazadas por las que captures: ${listarSeries(conCoordenadas)}`,
    );
  }
  if (cambiaASalirDeExterior && conCoordenadas.length > 0) {
    avisos.push(
      `Se reemplazará la ubicación/nota actualmente guardada de ${conCoordenadas.length} registro(s) por la nota que captures (o quedará vacía si no capturas nada), porque el área "${area}" no lleva coordenadas: ${listarSeries(conCoordenadas)}`,
    );
  }

  const cambios: Record<string, string> = {};
  if (area) {
    cambios.area = area;
    // Fuera de Exterior se guarda la nota (o "N/A" si viene vacía), igual
    // que cuando se edita un registro por separado
    cambios.ubicacion = cambiaAExterior
      ? ubicacion.trim()
      : nota.trim() || "N/A";
  }
  if (permitirColor && color) {
    cambios.color = color === QUITAR_COLOR ? "" : color;
  }

  const hayCambios = Object.keys(cambios).length > 0;
  const faltaUbicacion = cambiaAExterior && !ubicacion.trim();
  const faltaConfirmar = avisos.length > 0 && !confirmado;
  const puedeAplicar = hayCambios && !faltaUbicacion && !faltaConfirmar;

  const aplicar = async () => {
    if (!puedeAplicar) return;

    const pendientes = [...items];
    let actualizados = 0;
    let fallidos = 0;
    setProgreso(0);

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
            body: JSON.stringify(cambios),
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

    if (fallidos > 0) {
      onError(
        `Edición terminada con errores: ${actualizados} actualizados, ${fallidos} fallidos.`,
      );
    } else {
      onSuccess(`${actualizados} registro(s) actualizados correctamente.`);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-rose-100 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-rose-100 pb-3">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <PencilLine className="w-4 h-4 text-[#C2005A]" />
            Editar {items.length} registro{items.length === 1 ? "" : "s"}
          </h2>
          <button
            onClick={onClose}
            disabled={progreso !== null}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block font-semibold text-slate-600 mb-1">
            Área nueva
          </label>
          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setConfirmado(false);
            }}
            disabled={progreso !== null}
            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer"
          >
            <option value={SIN_CAMBIO}>(sin cambio)</option>
            {AREAS_OPCIONES.map((op) => (
              <option key={op} value={op}>
                {op}
              </option>
            ))}
          </select>
        </div>

        {cambiaAExterior && (
          <CoordinateInput value={ubicacion} onChange={setUbicacion} required />
        )}

        {cambiaASalirDeExterior && (
          <NotaInput value={nota} onChange={setNota} disabled={progreso !== null} />
        )}

        {permitirColor && (
          <div>
            <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-2">
              Color nuevo
              <ColorCamaraDot color={color} />
            </label>
            <select
              value={color}
              onChange={(e) => setColor(e.target.value)}
              disabled={progreso !== null}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer"
            >
              <option value={SIN_CAMBIO}>(sin cambio)</option>
              {COLORES_CAMARA_OPCIONES.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
              <option value={QUITAR_COLOR}>Quitar color</option>
            </select>
          </div>
        )}

        <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 rounded-xl p-3">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#C2005A]" />
          <span>
            El cambio se aplica a los {items.length} registros seleccionados.
            El estado, la marca, las
            observaciones y los demás datos no se tocan.
          </span>
        </div>

        {avisos.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2 text-[11px] text-amber-800">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Revisa antes de aplicar
            </div>
            <ul className="pl-4 list-disc space-y-1">
              {avisos.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
            <label className="flex items-start gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={confirmado}
                onChange={(e) => setConfirmado(e.target.checked)}
                disabled={progreso !== null}
                className="w-4 h-4 mt-0.5 accent-amber-600 cursor-pointer"
              />
              <span>
                {cambiaAExterior
                  ? "Entiendo que se reemplazarán las coordenadas guardadas. Marca para continuar"
                  : "Entiendo que se reemplazará la ubicación/nota actual guardada. Marca para continuar"}
              </span>
            </label>
          </div>
        )}

        {faltaUbicacion && (
          <p className="text-red-600">
            Captura las coordenadas: son obligatorias cuando el área es Exterior.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={progreso !== null}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={aplicar}
            disabled={progreso !== null || !puedeAplicar}
            className="px-4 py-2 bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {progreso !== null
              ? `Aplicando ${progreso}/${items.length}...`
              : "Aplicar cambios"}
          </button>
        </div>
      </div>
    </div>
  );
};
