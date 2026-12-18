import React from 'react';
import {
  Pencil, X, FileText, Users, PlusCircle, Barcode, Camera, RefreshCw,
  Boxes, Trash2, CheckCircle2, AlertCircle, History,
} from 'lucide-react';
import { NOMBRES, type SalidaData, type DispositivoData } from '../../types/inventario.ts';
import { obtenerNombreCategoria, formatearFechaBonita, renderBadgeEstadoRetorno } from './salidaHelpers.tsx';

interface EditarSalidaModalProps {
  salida: SalidaData | null;
  edicionRecuperada: boolean;
  setEdicionRecuperada: (v: boolean) => void;

  nombre: string;
  setNombre: (v: string) => void;

  personal: string[];
  personaSeleccionada: string;
  setPersonaSeleccionada: (v: string) => void;
  agregarPersona: () => void;
  quitarPersona: (nombre: string) => void;

  hasCameraPermission: boolean | null;
  scanning: boolean;
  startCameraStream: () => void;
  stopCameraStream: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;

  inputRef: React.RefObject<HTMLInputElement | null>;
  barcode: string;
  setBarcode: (v: string) => void;
  loadingScan: boolean;
  buscarYAgregar: (codigo: string) => void;

  items: DispositivoData[];
  quitarItem: (disp: DispositivoData) => void;

  error: string | null;
  setError: (msg: string | null) => void;
  loadingGuardar: boolean;
  onGuardar: () => void;
  onCerrar: () => void;
}

export const EditarSalidaModal: React.FC<EditarSalidaModalProps> = ({
  salida,
  edicionRecuperada,
  setEdicionRecuperada,
  nombre,
  setNombre,
  personal,
  personaSeleccionada,
  setPersonaSeleccionada,
  agregarPersona,
  quitarPersona,
  hasCameraPermission,
  scanning,
  startCameraStream,
  stopCameraStream,
  videoRef,
  inputRef,
  barcode,
  setBarcode,
  loadingScan,
  buscarYAgregar,
  items,
  quitarItem,
  error,
  setError,
  loadingGuardar,
  onGuardar,
  onCerrar,
}) => {
  if (!salida) return null;

  const opcionesDisponibles = NOMBRES.filter((n) => !personal.includes(n));
  const pendientes = items.filter((d) => !d.estadoRetorno).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-rose-100 shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">

        <div className="flex items-start justify-between px-6 py-4 border-b border-rose-100/60 bg-rose-50/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Pencil className="w-5 h-5 text-[#C2005A] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-slate-800 text-base truncate">
                Editar Salida
              </h3>
              <p className="text-xs text-slate-500 font-medium truncate">
                {salida.nombre} · {formatearFechaBonita(salida.fecha)}
              </p>
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-rose-100/50 transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {edicionRecuperada && (
            <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-2xl flex items-center justify-between gap-3 text-sky-900 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <History className="w-4 h-4 text-sky-600 shrink-0" />
                <p className="text-xs font-bold">
                  Se recuperaron cambios sin guardar. Continúa donde te quedaste.
                </p>
              </div>
              <button
                onClick={() => setEdicionRecuperada(false)}
                className="text-sky-500 hover:text-sky-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-3 text-rose-700 text-xs font-bold shadow-2xs">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button onClick={() => setError(null)} className="cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* NOMBRE */}
          <div className="space-y-2.5">
            <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#C2005A]" />
              Nombre o Destino de la Salida
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full bg-slate-50/80 border border-slate-200/80 rounded-2xl px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#C2005A] transition-all font-medium"
            />
          </div>

          {/* PERSONAL */}
          <div className="space-y-2.5 pt-4 border-t border-rose-100/60">
            <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#C2005A]" />
              Personal responsable
            </label>

            {personal.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {personal.map((persona) => (
                  <span
                    key={persona}
                    className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200/80 text-[#C2005A] text-xs font-bold px-2.5 py-1 rounded-lg"
                  >
                    {persona}
                    <button
                      type="button"
                      onClick={() => quitarPersona(persona)}
                      className="hover:text-rose-900 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Sin personal asignado.</p>
            )}

            <div className="flex gap-2">
              <select
                value={personaSeleccionada}
                onChange={(e) => setPersonaSeleccionada(e.target.value)}
                className="flex-1 min-w-0 bg-slate-50/80 border border-slate-200/80 rounded-xl px-3 py-2.5 text-xs font-medium outline-none focus:border-[#C2005A] transition-all cursor-pointer"
              >
                <option value="">Selecciona una persona...</option>
                {opcionesDisponibles.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={agregarPersona}
                disabled={!personaSeleccionada}
                className="bg-[#C2005A] hover:bg-[#A3004C] text-white font-bold px-3.5 py-2.5 rounded-xl text-xs transition-all disabled:opacity-50 cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Agregar
              </button>
            </div>
          </div>

          {/* ESCANEAR NUEVOS DISPOSITIVOS */}
          <div className="space-y-3 bg-rose-50/30 p-4 rounded-2xl border border-rose-100/80">
            <div className="flex justify-between items-center gap-2">
              <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Barcode className="w-4 h-4 text-[#C2005A]" />
                Agregar dispositivos
              </span>
              {hasCameraPermission && (
                <button
                  onClick={scanning ? stopCameraStream : startCameraStream}
                  className="text-[11px] font-bold text-[#C2005A] bg-white px-2.5 py-1 rounded-lg border border-rose-200/60 cursor-pointer flex items-center gap-1 shadow-2xs shrink-0"
                >
                  <Camera className="w-3 h-3" />
                  {scanning ? 'Apagar Cámara' : 'Cámara'}
                </button>
              )}
            </div>

            {scanning && (
              <div className="relative w-full h-44 bg-black rounded-xl overflow-hidden flex items-center justify-center">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              </div>
            )}

            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                placeholder="Escanea con la pistola USB o escribe el NS..."
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') buscarYAgregar(barcode);
                }}
                className="flex-1 min-w-0 bg-white border border-rose-200/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium outline-none focus:border-[#C2005A]"
              />
              <button
                onClick={() => buscarYAgregar(barcode)}
                disabled={loadingScan}
                className="bg-[#C2005A] hover:bg-[#A3004C] text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5 shrink-0"
              >
                {loadingScan ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PlusCircle className="w-3.5 h-3.5" />
                )}
                Agregar
              </button>
            </div>
          </div>

          {/* LISTA DE DISPOSITIVOS */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-slate-600 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-[#C2005A]" />
              Dispositivos ({pendientes} pendientes de {items.length})
            </p>

            {items.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs italic font-medium border-2 border-dashed border-rose-100 rounded-2xl">
                La salida debe tener al menos un dispositivo.
              </div>
            ) : (
              <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <li
                    key={item._id || `${item.num_serie}-${idx}`}
                    className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-xs flex justify-between items-center gap-2 shadow-2xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[#C2005A] font-black block text-sm truncate">
                        {item.num_serie}
                      </span>
                      <span className="text-slate-400 text-[11px] font-medium">
                        {obtenerNombreCategoria(item.categoria)} · {item.marca || item.modelo || 'N/A'}
                      </span>
                    </div>

                    {item.estadoRetorno ? (
                      <span title="Ya se procesó su retorno; no se puede quitar" className="shrink-0">
                        {renderBadgeEstadoRetorno(item.estadoRetorno)}
                      </span>
                    ) : (
                      <button
                        onClick={() => quitarItem(item)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-100/60 rounded-xl transition-all cursor-pointer shrink-0"
                        title="Quitar de la salida"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="px-4 py-3 sm:px-6 sm:py-4 border-t border-rose-100/60 bg-rose-50/40 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2 shrink-0">
          <button
            onClick={onCerrar}
            className="w-full sm:w-auto bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-xl text-xs transition-all cursor-pointer text-center"
          >
            Cancelar
          </button>
          <button
            onClick={onGuardar}
            disabled={loadingGuardar || items.length === 0}
            className="w-full sm:w-auto bg-[#C2005A] hover:bg-[#A3004C] text-white font-extrabold px-6 py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loadingGuardar ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Guardar Cambios
          </button>
        </div>
      </div>
    </div>
  );
};
