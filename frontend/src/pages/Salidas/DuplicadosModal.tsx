import React from 'react';
import { Layers, X, Check } from 'lucide-react';
import { type DispositivoData } from '../../types/inventario.ts';
import { obtenerNombreCategoria } from './salidaHelpers.tsx';

interface DuplicadosModalProps {
  coincidencias: DispositivoData[];
  onCerrar: () => void;
  onSeleccionar: (disp: DispositivoData) => void;
}

export const DuplicadosModal: React.FC<DuplicadosModalProps> = ({
  coincidencias,
  onCerrar,
  onSeleccionar,
}) => {
  if (coincidencias.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-rose-100 shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150 p-6 space-y-4">
        <div className="flex justify-between items-start border-b border-rose-100/60 pb-3">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-[#C2005A]" />
            <div>
              <h3 className="font-bold text-slate-800 text-base">
                Coincidencias Múltiples Encontradas
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                El número de serie{' '}
                <span className="font-mono font-bold text-[#C2005A]">
                  "{coincidencias[0]?.num_serie}"
                </span>{' '}
                está registrado {coincidencias.length} veces. Selecciona el correcto:
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {coincidencias.map((disp, idx) => (
            <div
              key={disp._id || idx}
              onClick={() => onSeleccionar(disp)}
              className="p-3.5 bg-slate-50 hover:bg-rose-50/80 border border-slate-200/80 hover:border-rose-300 rounded-2xl transition-all cursor-pointer flex justify-between items-center group shadow-2xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold bg-rose-100 text-[#C2005A] px-2 py-0.5 rounded-md">
                    {obtenerNombreCategoria(disp.categoria)}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {disp.marca || ''} {disp.modelo || ''}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Ubicación / Área: <b>{disp.area || disp.ubicacion || 'Sin especificar'}</b>
                </p>
              </div>

              <span className="text-xs font-bold text-[#C2005A] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                Seleccionar <Check className="w-4 h-4" />
              </span>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-rose-100/60 flex justify-end">
          <button
            type="button"
            onClick={onCerrar}
            className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-4 py-2 rounded-xl text-xs transition-all cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
