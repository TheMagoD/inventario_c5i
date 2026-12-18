import React from 'react';
import {
  ListFilter, Search, RefreshCw, Boxes, Users, ChevronDown,
  ChevronLeft, ChevronRight, RotateCcw, Pencil,
} from 'lucide-react';
import { type SalidaData } from '../../types/inventario.ts';
import { formatearFechaBonita } from './salidaHelpers.tsx';

interface SalidasActivasTabProps {
  loadingSalidas: boolean;
  searchActivas: string;
  setSearchActivas: (v: string) => void;
  fetchSalidasActivas: () => void;

  salidasFiltradas: SalidaData[];
  salidasPaginadas: SalidaData[];
  paginaActivas: number;
  setPaginaActivas: React.Dispatch<React.SetStateAction<number>>;
  totalPaginasActivas: number;

  abrirDetalleModal: (salida: SalidaData) => void;
  abrirModalRetorno: (salida: SalidaData) => void;
  abrirEdicionSalida: (salida: SalidaData) => void;
}

export const SalidasActivasTab: React.FC<SalidasActivasTabProps> = ({
  loadingSalidas,
  searchActivas,
  setSearchActivas,
  fetchSalidasActivas,
  salidasFiltradas,
  salidasPaginadas,
  paginaActivas,
  setPaginaActivas,
  totalPaginasActivas,
  abrirDetalleModal,
  abrirModalRetorno,
  abrirEdicionSalida,
}) => {
  return (
    <div className="bg-white p-6 rounded-3xl border border-rose-100/80 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
          <ListFilter className="w-4 h-4 text-[#C2005A]" />
          Registros de Salidas Activas
        </h2>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por motivo, persona o NS..."
              value={searchActivas}
              onChange={(e) => setSearchActivas(e.target.value)}
              className="w-full bg-slate-50/80 border border-slate-200/80 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-[#C2005A] transition-all"
            />
          </div>
          <button
            onClick={fetchSalidasActivas}
            className="text-xs text-[#C2005A] bg-rose-50 hover:bg-rose-100/80 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSalidas ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {loadingSalidas ? (
        <div className="py-12 text-center text-slate-400 text-xs font-medium">
          Cargando salidas registradas...
        </div>
      ) : salidasFiltradas.length === 0 ? (
        <div className="py-12 text-center border-2 border-dashed border-rose-100 rounded-2xl space-y-2">
          <Boxes className="w-10 h-10 text-rose-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No se encontraron salidas activas</p>
          <p className="text-xs text-slate-400">
            {searchActivas ? 'Prueba con otro término de búsqueda.' : 'Haz clic en "Nueva Salida" para registrar productos.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {salidasPaginadas.map((salida) => {
              const pendientesCount = salida.dispositivos?.filter(d => !d.estadoRetorno).length || 0;

              return (
                <div
                  key={salida._id}
                  className="p-5 bg-gradient-to-br from-rose-50/20 to-slate-50/50 rounded-2xl border border-rose-100/80 hover:border-rose-300/80 transition-all flex flex-col justify-between shadow-2xs hover:shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full uppercase font-black tracking-wider">
                          {salida.estado || 'Activa'}
                        </span>
                        <h3 className="font-bold text-slate-800 text-base mt-1.5">
                          {salida.nombre}
                        </h3>
                        {salida.nombres && salida.nombres.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            <p className="text-xs text-slate-500 font-semibold">
                              {salida.nombres.join(', ')}
                            </p>
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] bg-white px-2 py-1 rounded-lg border border-slate-200/60 text-slate-500 font-semibold shadow-2xs">
                        {formatearFechaBonita(salida.fecha)}
                      </span>
                    </div>

                    <div className="border-t border-rose-100/60 pt-3">
                      <div className="flex justify-between items-center mb-2">
                        <p className="text-xs font-bold text-slate-600">
                          Pendientes ({pendientesCount} de {salida.dispositivos?.length || 0}):
                        </p>
                        <button
                          onClick={() => abrirDetalleModal(salida)}
                          className="text-xs text-[#C2005A] font-bold flex items-center gap-1 cursor-pointer hover:underline"
                        >
                          Ver detalle <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 flex gap-2">
                    <button
                      onClick={() => abrirEdicionSalida(salida)}
                      className="shrink-0 bg-white text-[#C2005A] border border-rose-200 hover:bg-rose-50 font-bold px-3.5 py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-2xs flex items-center justify-center gap-1.5"
                      title="Editar nombre, personal y agregar o quitar dispositivos"
                    >
                      <Pencil className="w-4 h-4" />
                      Editar
                    </button>
                    <button
                      onClick={() => abrirModalRetorno(salida)}
                      className="flex-1 bg-[#C2005A] hover:bg-[#A3004C] text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-xs flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Procesar Devoluciones / Instalados
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPaginasActivas > 1 && (
            <div className="flex items-center justify-between border-t border-rose-100/60 pt-4 mt-4">
              <p className="text-xs text-slate-500 font-medium">
                Mostrando <span className="font-bold text-slate-700">{salidasPaginadas.length}</span> de <span className="font-bold text-slate-700">{salidasFiltradas.length}</span> salidas
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPaginaActivas((prev) => Math.max(prev - 1, 1))}
                  disabled={paginaActivas === 1}
                  className="p-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all shadow-2xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-700 px-2">
                  Página {paginaActivas} de {totalPaginasActivas}
                </span>
                <button
                  onClick={() => setPaginaActivas((prev) => Math.min(prev + 1, totalPaginasActivas))}
                  disabled={paginaActivas === totalPaginasActivas}
                  className="p-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all shadow-2xs"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
