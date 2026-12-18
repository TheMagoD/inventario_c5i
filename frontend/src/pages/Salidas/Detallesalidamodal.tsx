import React from 'react';
import { X, Users, Boxes } from 'lucide-react';
import { type SalidaData } from '../../types/inventario.ts';
import { obtenerNombreCategoria, formatearFechaBonita, renderBadgeEstadoRetorno } from './salidaHelpers.tsx';

interface DetalleSalidaModalProps {
  salida: SalidaData | null;
  onCerrar: () => void;
}

export const DetalleSalidaModal: React.FC<DetalleSalidaModalProps> = ({
  salida,
  onCerrar,
}) => {
  if (!salida) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-rose-100 shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-start border-b border-rose-100/60 p-6 pb-4 shrink-0">
          <div>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full uppercase font-black tracking-wider">
              {salida.estado || 'Activa'}
            </span>
            <h3 className="font-bold text-slate-800 text-base mt-1.5">
              {salida.nombre}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {formatearFechaBonita(salida.fecha)}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 pt-4 space-y-5 overflow-y-auto">
          {/* Personal responsable (solo lectura) */}
          <div className="space-y-2.5">
            <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#C2005A]" />
              Personal responsable
            </label>

            {salida.nombres && salida.nombres.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {salida.nombres.map((nombre) => (
                  <span
                    key={nombre}
                    className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200/80 text-[#C2005A] text-xs font-bold px-2.5 py-1 rounded-lg"
                  >
                    {nombre}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Sin personal asignado todavía.</p>
            )}
          </div>

          {/* Dispositivos */}
          <div className="space-y-2.5 border-t border-rose-100/60 pt-4">
            <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-[#C2005A]" />
              Dispositivos ({salida.dispositivos?.filter(d => !d.estadoRetorno).length || 0} pendientes de {salida.dispositivos?.length || 0})
            </label>
            <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {salida.dispositivos?.map((disp, i) => (
                <li
                  key={disp._id || i}
                  className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/80 text-xs flex justify-between items-center"
                >
                  <div>
                    <span className="font-mono text-[#C2005A] font-bold">
                      {disp.num_serie}
                    </span>
                    <span className="text-slate-400 text-[10px] ml-2 font-medium">
                      {obtenerNombreCategoria(disp.categoria)}
                    </span>
                  </div>
                  {renderBadgeEstadoRetorno(disp.estadoRetorno)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="p-6 pt-4 border-t border-rose-100/60 shrink-0">
          <button
            type="button"
            onClick={onCerrar}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
