import React, { useEffect } from "react";
import type { MarcaOpcion } from "../../utils/marcas";

interface MarcaFilterSelectProps {
  value: string;
  onChange: (valor: string) => void;
  opciones: MarcaOpcion[];
}

// Filtro de marca: las opciones salen de las marcas registradas en la categoría
export const MarcaFilterSelect: React.FC<MarcaFilterSelectProps> = ({
  value,
  onChange,
  opciones,
}) => {
  // Si la marca seleccionada ya no existe (p. ej. se eliminó su último
  // registro), se regresa a "Todas" para no dejar la tabla vacía.
  useEffect(() => {
    if (
      value !== "TODAS" &&
      opciones.length > 0 &&
      !opciones.some((op) => op.valor === value)
    ) {
      onChange("TODAS");
    }
  }, [value, opciones, onChange]);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
      title="Filtrar por marca"
    >
      <option value="TODAS">Todas las marcas</option>
      {opciones.map((op) => (
        <option key={op.valor} value={op.valor}>
          {op.etiqueta} ({op.total})
        </option>
      ))}
    </select>
  );
};
