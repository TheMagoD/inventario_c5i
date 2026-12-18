import React from "react";
import { COLORES_CAMARA_CSS } from "../../types/inventario";

interface ColorCamaraDotProps {
  color?: string | null;
  className?: string;
}

// Circulito con el color físico de la cámara. Si no tiene color, no pinta nada.
export const ColorCamaraDot: React.FC<ColorCamaraDotProps> = ({
  color,
  className = "",
}) => {
  if (!color || !COLORES_CAMARA_CSS[color]) return null;

  return (
    <span
      title={`Color: ${color}`}
      aria-label={`Color ${color}`}
      className={`inline-block w-3 h-3 rounded-full border border-slate-400 shadow-sm shrink-0 align-middle ${className}`}
      style={{ backgroundColor: COLORES_CAMARA_CSS[color] }}
    />
  );
};
