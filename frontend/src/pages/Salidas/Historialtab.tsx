import React from 'react';
import {
  History, Search, RefreshCw, Calendar, FilterX, Boxes,
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { type SalidaData } from '../../types/inventario.ts';
import { obtenerNombreCategoria, formatearFechaBonita, renderBadgeEstadoRetorno } from './salidaHelpers.tsx';

interface HistorialTabProps {
  loadingHistorial: boolean;
  searchHistorial: string;
  setSearchHistorial: (v: string) => void;
  fechaInicioHistorial: string;
  setFechaInicioHistorial: (v: string) => void;
  fechaFinHistorial: string;
  setFechaFinHistorial: (v: string) => void;
  fetchHistorial: () => void;

  expandedHistorialId: string | null;
  setExpandedHistorialId: (id: string | null) => void;

  historialFiltrado: SalidaData[];
  historialPaginado: SalidaData[];
  paginaHistorial: number;
  setPaginaHistorial: React.Dispatch<React.SetStateAction<number>>;
  totalPaginasHistorial: number;
}

export const HistorialTab: React.FC<HistorialTabProps> = ({
  loadingHistorial,
  searchHistorial,
  setSearchHistorial,
  fechaInicioHistorial,
  setFechaInicioHistorial,
  fechaFinHistorial,
  setFechaFinHistorial,
  fetchHistorial,
  expandedHistorialId,
  setExpandedHistorialId,
  historialFiltrado,
  historialPaginado,
  paginaHistorial,
  setPaginaHistorial,
  totalPaginasHistorial,
}) => {
  return (
    <div className="bg-white p-4 sm:p-6 md:p-8 rounded-3xl border border-rose-100/80 shadow-xs space-y-5 sm:space-y-6">

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-rose-100/60 pb-5">
        <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2 shrink-0">
          <History className="w-4 h-4 text-[#C2005A]" />
          Historial de Salidas
        </h2>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full xl:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar registro/NS..."
              value={searchHistorial}
              onChange={(e) => setSearchHistorial(e.target.value)}
              className="w-full bg-slate-50/80 border border-slate-200/80 rounded-xl pl-10 pr-3 py-2 text-xs font-medium outline-none focus:border-[#C2005A] focus:bg-white transition-all shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex flex-col xs:flex-row items-stretch xs:items-center justify-between gap-2 bg-slate-50/80 border border-slate-200/80 rounded-xl p-2 sm:px-3 sm:py-1.5 text-xs shadow-2xs flex-1">
              <div className="flex items-center gap-1.5 justify-between xs:justify-start">
                <span className="text-[10px] uppercase font-black text-slate-400">De:</span>
                <input
                  type="date"
                  value={fechaInicioHistorial}
                  onChange={(e) => setFechaInicioHistorial(e.target.value)}
                  className="bg-transparent text-slate-700 font-semibold outline-none text-xs cursor-pointer"
                  title="Fecha Inicio"
                />
              </div>

              <span className="hidden xs:inline text-slate-300 font-light">|</span>
              <div className="h-px w-full bg-slate-200 xs:hidden"></div>

              <div className="flex items-center gap-1.5 justify-between xs:justify-start">
                <span className="text-[10px] uppercase font-black text-slate-400">A:</span>
                <input
                  type="date"
                  value={fechaFinHistorial}
                  onChange={(e) => setFechaFinHistorial(e.target.value)}
                  className="bg-transparent text-slate-700 font-semibold outline-none text-xs cursor-pointer"
                  title="Fecha Fin"
                />
              </div>

              {(fechaInicioHistorial || fechaFinHistorial) && (
                <button
                  onClick={() => {
                    setFechaInicioHistorial('');
                    setFechaFinHistorial('');
                  }}
                  className="self-end xs:self-center p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-100/60 transition-colors"
                  title="Limpiar fechas"
                >
                  <FilterX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={fetchHistorial}
              className="p-2.5 sm:p-2 text-[#C2005A] bg-rose-50 hover:bg-rose-100/80 rounded-xl transition-all cursor-pointer shrink-0 shadow-2xs border border-rose-100 flex items-center justify-center h-full"
              title="Actualizar historial"
            >
              <RefreshCw className={`w-4 h-4 ${loadingHistorial ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {(fechaInicioHistorial || fechaFinHistorial) && (
        <div className="bg-rose-50/60 p-3 sm:p-3.5 rounded-2xl border border-rose-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-rose-950 font-medium">
            <Calendar className="w-4 h-4 text-[#C2005A] shrink-0" />
            <span className="text-[11px] sm:text-xs">
              Filtrando salidas {fechaInicioHistorial ? `desde el ${formatearFechaBonita(fechaInicioHistorial)}` : ''}{' '}
              {fechaFinHistorial ? `hasta el ${formatearFechaBonita(fechaFinHistorial)}` : ''}
            </span>
          </div>
          <button
            onClick={() => {
              setFechaInicioHistorial('');
              setFechaFinHistorial('');
            }}
            className="text-xs font-bold text-[#C2005A] hover:text-rose-800 flex items-center gap-1 cursor-pointer self-end sm:self-center shrink-0"
          >
            <FilterX className="w-3.5 h-3.5" />
            Quitar Filtro
          </button>
        </div>
      )}

      {loadingHistorial ? (
        <div className="py-16 text-center text-slate-400 text-xs font-medium">
          Cargando historial de salidas...
        </div>
      ) : historialFiltrado.length === 0 ? (
        <div className="py-12 sm:py-16 text-center border-2 border-dashed border-rose-100 rounded-3xl space-y-2 px-4">
          <Boxes className="w-10 h-10 text-rose-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No hay salidas en el historial</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {searchHistorial || fechaInicioHistorial || fechaFinHistorial
              ? 'No hay registros que coincidan con el rango de fechas o búsqueda.'
              : 'Las salidas completadas aparecerán en esta sección.'}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {historialPaginado.map((salida) => {
              const isExpanded = expandedHistorialId === salida._id;
              return (
                <div
                  key={salida._id}
                  className="p-3.5 sm:p-5 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-200/70 hover:border-rose-200 transition-all space-y-3 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[9px] sm:text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full uppercase font-black shrink-0">
                        Completada
                      </span>
                      <div>
                        <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                          {salida.nombre}
                        </h3>
                        {salida.nombres && salida.nombres.length > 0 && (
                          <p className="text-[11px] text-slate-500 font-medium">
                            Responsables: {salida.nombres.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/50">
                      <span className="text-[11px] sm:text-xs bg-white border border-slate-200 text-slate-600 font-medium px-2.5 py-1 rounded-lg sm:rounded-xl shadow-2xs">
                        {formatearFechaBonita(salida.fecha)}
                      </span>
                      <button
                        onClick={() => setExpandedHistorialId(isExpanded ? null : salida._id)}
                        className="text-xs text-[#C2005A] hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer bg-white sm:bg-transparent border sm:border-none border-rose-100 px-2.5 py-1 sm:p-0 rounded-lg shadow-2xs sm:shadow-none"
                      >
                        {isExpanded ? (
                          <>Ocultar <ChevronUp className="w-3.5 h-3.5" /></>
                        ) : (
                          <>Productos ({salida.dispositivos?.length || 0}) <ChevronDown className="w-3.5 h-3.5" /></>
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-200/60 pt-3 animate-in fade-in duration-150">
                      <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {salida.dispositivos?.map((disp, i) => (
                          <li
                            key={disp._id || i}
                            className="bg-white p-3 rounded-xl border border-slate-200/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[#C2005A] font-bold bg-rose-50/60 px-2 py-0.5 rounded-md border border-rose-100">
                                  {disp.num_serie}
                                </span>
                                <span className="text-slate-500 font-medium text-[11px] sm:text-xs">
                                  {obtenerNombreCategoria(disp.categoria)}
                                </span>
                              </div>

                              {disp.observaciones && (
                                <p className="text-[10px] sm:text-[11px] text-slate-500 italic font-medium leading-tight">
                                  Obs: {disp.observaciones}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                              {disp.ubicacionFinal && (
                                <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium italic bg-slate-100/80 px-2 py-0.5 rounded-md border border-slate-200/50">
                                  {disp.ubicacionFinal}
                                </span>
                              )}
                              {renderBadgeEstadoRetorno(disp.estadoRetorno)}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {totalPaginasHistorial > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-rose-100/60 pt-4 mt-5">
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium text-center sm:text-left">
                Mostrando <span className="font-bold text-slate-700">{historialPaginado.length}</span> de <span className="font-bold text-slate-700">{historialFiltrado.length}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPaginaHistorial((prev) => Math.max(prev - 1, 1))}
                  disabled={paginaHistorial === 1}
                  className="p-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all shadow-2xs"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-700 px-2">
                  {paginaHistorial} / {totalPaginasHistorial}
                </span>
                <button
                  onClick={() => setPaginaHistorial((prev) => Math.min(prev + 1, totalPaginasHistorial))}
                  disabled={paginaHistorial === totalPaginasHistorial}
                  className="p-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all shadow-2xs"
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
