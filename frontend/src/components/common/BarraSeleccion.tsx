// Barra que aparece cuando hay filas seleccionadas con las casillas de la
// tabla. Desde aquí se exporta solo lo seleccionado (para el documento que se
// firma), se editan o se eliminan los registros en bloque.
import React from "react";
import { CheckSquare, FileSpreadsheet, FileText, PencilLine, Trash2, X } from "lucide-react";

interface BarraSeleccionProps {
  total: number;
  onExportarExcel: () => void;
  onExportarPDF: () => void;
  // Sin esta función no se muestra el botón: hay categorías sin área que
  // editar en bloque (Postes, Licencias)
  onEditar?: () => void;
  onEliminar: () => void;
  onLimpiar: () => void;
}

export const BarraSeleccion: React.FC<BarraSeleccionProps> = ({
  total,
  onExportarExcel,
  onExportarPDF,
  onEditar,
  onEliminar,
  onLimpiar,
}) => {
  if (total === 0) return null;

  return (
    <div className="bg-[#C2005A]/5 border border-[#C2005A]/20 rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
      <div className="flex items-center gap-2 font-bold text-[#C2005A] mr-auto">
        <CheckSquare className="w-4 h-4" />
        {total} seleccionado{total === 1 ? "" : "s"}
      </div>

      <button
        type="button"
        onClick={onExportarExcel}
        className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
        Excel ({total})
      </button>

      <button
        type="button"
        onClick={onExportarPDF}
        className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        <FileText className="w-3.5 h-3.5 text-rose-400" />
        PDF ({total})
      </button>

      {onEditar && (
        <button
          type="button"
          onClick={onEditar}
          className="bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <PencilLine className="w-3.5 h-3.5" />
          Editar seleccionados
        </button>
      )}

      <button
        type="button"
        onClick={onEliminar}
        className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
        Eliminar ({total})
      </button>

      <button
        type="button"
        onClick={onLimpiar}
        className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
        Limpiar
      </button>
    </div>
  );
};
