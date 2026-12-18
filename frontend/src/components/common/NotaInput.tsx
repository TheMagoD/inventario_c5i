import React from "react";
import { StickyNote } from "lucide-react";

interface NotaInputProps {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

// Campo de comentario/nota libre para cuando el área NO es Exterior.
// Se guarda en el mismo campo "ubicacion" y se muestra en la tabla
// debajo del área, igual que las coordenadas.
export const NotaInput: React.FC<NotaInputProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <div className="space-y-1">
      <label className="block font-semibold text-slate-600 text-xs flex items-center gap-1">
        <StickyNote className="w-3.5 h-3.5 text-[#C2005A]" />
        Comentario / Nota
        <span className="text-slate-400 font-normal">(opcional)</span>
      </label>
      <input
        type="text"
        value={value === "N/A" ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Ej. Estante 3, caja azul / Asignada a videowall"
        maxLength={200}
        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] text-xs disabled:opacity-50"
      />
      <p className="text-[10px] text-slate-400">
        Se mostrará en la tabla debajo del área.
      </p>
    </div>
  );
};
