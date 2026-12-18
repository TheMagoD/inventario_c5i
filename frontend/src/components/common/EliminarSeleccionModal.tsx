// Borrado en bloque de los registros seleccionados en la tabla.
// Muestra cuáles se van a eliminar y exige confirmarlo, porque no se puede
// deshacer.
import React, { useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";

interface ItemEliminable {
  _id: string;
  num_serie?: string;
  nombre?: string;
}

interface EliminarSeleccionModalProps {
  items: ItemEliminable[];
  // Cada categoría tiene su propia ruta de borrado
  urlEliminar: (item: ItemEliminable) => string;
  token: string | null;
  onClose: () => void;
  onTerminado: (resultado: { mensaje: string; conErrores: boolean }) => void;
  // Debe ser 1 cuando los registros viven dentro de un mismo documento
  // (categorías dinámicas), para que las peticiones no se pisen entre ellas.
  concurrencia?: number;
}

export const EliminarSeleccionModal: React.FC<EliminarSeleccionModalProps> = ({
  items,
  urlEliminar,
  token,
  onClose,
  onTerminado,
  concurrencia = 8,
}) => {
  const [confirmado, setConfirmado] = useState(false);
  const [progreso, setProgreso] = useState<number | null>(null);
  // Copia fija: la lista no debe cambiar mientras se está borrando
  const [aEliminar] = useState(items);

  const eliminar = async () => {
    if (!confirmado || progreso !== null) return;

    const pendientes = [...aEliminar];
    let eliminados = 0;
    let fallidos = 0;
    setProgreso(0);

    const trabajador = async () => {
      while (pendientes.length > 0) {
        const item = pendientes.shift();
        if (!item) break;
        try {
          const res = await fetch(urlEliminar(item), {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) eliminados++;
          else fallidos++;
        } catch {
          fallidos++;
        }
        setProgreso(eliminados + fallidos);
      }
    };

    await Promise.all(
      Array.from({ length: Math.max(1, concurrencia) }, trabajador),
    );

    onTerminado(
      fallidos > 0
        ? {
            mensaje: `Borrado terminado con errores: ${eliminados} eliminados, ${fallidos} fallidos.`,
            conErrores: true,
          }
        : {
            mensaje: `${eliminados} registro(s) eliminados correctamente.`,
            conErrores: false,
          },
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-rose-100 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-rose-100 pb-3">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-red-600" />
            Eliminar {aEliminar.length} registro
            {aEliminar.length === 1 ? "" : "s"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={progreso !== null}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
          {aEliminar.map((item) => (
            <li key={item._id} className="px-3 py-1.5 text-slate-700">
              <span className="font-bold">{item.num_serie || item._id}</span>
              {item.nombre && (
                <span className="text-slate-400"> · {item.nombre}</span>
              )}
            </li>
          ))}
        </ul>

        <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-2 text-[11px] text-red-700">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Esta acción no se puede deshacer
          </div>
          <label className="flex items-start gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={confirmado}
              onChange={(e) => setConfirmado(e.target.checked)}
              disabled={progreso !== null}
              className="w-4 h-4 mt-0.5 accent-red-600 cursor-pointer"
            />
            <span>Entiendo que se borrarán de forma permanente.</span>
          </label>
        </div>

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
            onClick={eliminar}
            disabled={!confirmado || progreso !== null}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            {progreso !== null
              ? `Eliminando ${progreso}/${aEliminar.length}...`
              : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
};
