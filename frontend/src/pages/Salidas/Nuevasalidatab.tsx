import React from 'react';
import {
  FileText, Users, X, Barcode, Camera, PlusCircle, RefreshCw,
  Boxes, Trash2, CheckCircle2, AlertCircle, History,
} from 'lucide-react';
import { NOMBRES, type DispositivoData } from '../../types/inventario.ts';
import { obtenerNombreCategoria } from './salidaHelpers.tsx';


interface NuevaSalidaTabProps {
  successMsg: string | null;
  borradorRecuperado: boolean;
  setBorradorRecuperado: (v: boolean) => void;
  descartarBorrador: () => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;

  nombreSalida: string;
  setNombreSalida: (v: string) => void;

  personalResponsable: string[];
  personaSeleccionadaNueva: string;
  setPersonaSeleccionadaNueva: (v: string) => void;
  agregarPersonaNuevaSalida: () => void;
  quitarPersonaNuevaSalida: (nombre: string) => void;

  hasCameraPermission: boolean | null;
  scanning: boolean;
  startCameraStream: () => void;
  stopCameraStream: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;

  searchInputRef: React.RefObject<HTMLInputElement | null>;
  barcodeInput: string;
  setBarcodeInput: (v: string) => void;
  loadingScan: boolean;
  buscarYAgregarDispositivo: (codigo: string) => void;

  itemsEscaneados: DispositivoData[];
  setItemsEscaneados: React.Dispatch<React.SetStateAction<DispositivoData[]>>;
  handleRemoveItem: (idOrNumSerie: string) => void;
  handleConfirmarSalida: () => void;
}

export const NuevaSalidaTab: React.FC<NuevaSalidaTabProps> = ({
  successMsg,
  borradorRecuperado,
  setBorradorRecuperado,
  descartarBorrador,
  errorMsg,
  setErrorMsg,
  nombreSalida,
  setNombreSalida,
  personalResponsable,
  personaSeleccionadaNueva,
  setPersonaSeleccionadaNueva,
  agregarPersonaNuevaSalida,
  quitarPersonaNuevaSalida,
  hasCameraPermission,
  scanning,
  startCameraStream,
  stopCameraStream,
  videoRef,
  searchInputRef,
  barcodeInput,
  setBarcodeInput,
  loadingScan,
  buscarYAgregarDispositivo,
  itemsEscaneados,
  setItemsEscaneados,
  handleRemoveItem,
  handleConfirmarSalida,
}) => {
  const opcionesDisponibles = NOMBRES.filter((n) => !personalResponsable.includes(n));
  const hayCambiosSinGuardar =
    nombreSalida.trim() !== '' || personalResponsable.length > 0 || itemsEscaneados.length > 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {borradorRecuperado && hayCambiosSinGuardar && (
        <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sky-900 text-sm shadow-2xs">
          <div className="flex items-center gap-3">
            <History className="w-5 h-5 text-sky-600 shrink-0" />
            <div>
              <p className="font-bold">Se recuperó información sin guardar</p>
              <p className="text-xs font-medium text-sky-800">
                Continúa donde te quedaste y confirma para guardar.
              </p>
            </div>
          </div>
          <div className="flex gap-2 self-end sm:self-center shrink-0">
            <button
              onClick={descartarBorrador}
              className="text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl cursor-pointer transition-all"
            >
              Descartar
            </button>
            <button
              onClick={() => setBorradorRecuperado(false)}
              className="text-xs font-bold bg-white hover:bg-sky-100 border border-sky-200 px-3 py-1.5 rounded-xl cursor-pointer transition-all"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm font-bold shadow-2xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-rose-700 text-sm font-medium shadow-2xs">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CAMPOS DE REGISTRO */}
      <div className="bg-white p-6 rounded-3xl border border-rose-100/80 shadow-xs space-y-5">
        <div className="space-y-3">
          <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#C2005A]" />
            1. Nombre o Destino de la Salida
          </label>
          <input
            type="text"
            placeholder="Ej. Mantenimiento Preventivo C5 - Zona Norte / Entrega a Oficina A"
            value={nombreSalida}
            onChange={(e) => setNombreSalida(e.target.value)}
            className="w-full bg-slate-50/80 border border-slate-200/80 rounded-2xl px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#C2005A] transition-all font-medium"
          />
        </div>

        {/* SELECCIÓN DE PERSONAL RESPONSABLE (lista desplegable, permite varios) */}
        <div className="space-y-3 pt-2 border-t border-rose-100/60">
          <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#C2005A]" />
            Personal responsable de esta salida
          </label>

          {personalResponsable.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {personalResponsable.map((nombre) => (
                <span
                  key={nombre}
                  className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200/80 text-[#C2005A] text-xs font-bold px-2.5 py-1 rounded-lg"
                >
                  {nombre}
                  <button
                    type="button"
                    onClick={() => quitarPersonaNuevaSalida(nombre)}
                    className="hover:text-rose-900 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {NOMBRES && NOMBRES.length > 0 ? (
            <div className="flex gap-2">
              <select
                value={personaSeleccionadaNueva}
                onChange={(e) => setPersonaSeleccionadaNueva(e.target.value)}
                className="flex-1 bg-slate-50/80 border border-slate-200/80 rounded-xl px-3 py-2.5 text-xs font-medium outline-none focus:border-[#C2005A] transition-all cursor-pointer"
              >
                <option value="">Selecciona una persona...</option>
                {opcionesDisponibles.map((nombre) => (
                  <option key={nombre} value={nombre}>{nombre}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={agregarPersonaNuevaSalida}
                disabled={!personaSeleccionadaNueva}
                className="bg-[#C2005A] hover:bg-[#A3004C] text-white font-bold px-3.5 py-2.5 rounded-xl text-xs transition-all disabled:opacity-50 cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Agregar
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">
              No hay personal definido en la constante NOMBRES.
            </p>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-rose-100/80 shadow-xs space-y-4">
        <div className="flex justify-between items-center">
          <label className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <Barcode className="w-4 h-4 text-[#C2005A]" />
            2. Escanear Productos del Inventario
          </label>
          {hasCameraPermission && (
            <button
              onClick={scanning ? stopCameraStream : startCameraStream}
              className="text-xs font-bold text-[#C2005A] bg-rose-50 hover:bg-rose-100/80 px-3.5 py-1.5 rounded-xl border border-rose-200/60 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <Camera className="w-3.5 h-3.5" />
              {scanning ? 'Apagar Cámara' : 'Usar Cámara'}
            </button>
          )}
        </div>

        {scanning && (
          <div className="relative w-full h-56 bg-black rounded-2xl overflow-hidden flex items-center justify-center border border-rose-200">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <div className="absolute inset-0 border-2 border-dashed border-rose-400 m-6 pointer-events-none rounded-xl flex items-center justify-center">
              <span className="bg-black/70 text-white text-[10px] px-3 py-1 rounded-full uppercase tracking-widest font-bold">
                Apunta al código de barras
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Escanea el código con la pistola USB o escribe el número de serie..."
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                buscarYAgregarDispositivo(barcodeInput);
              }
            }}
            className="flex-1 bg-slate-50/80 border border-slate-200/80 rounded-2xl px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#C2005A] transition-all font-medium"
          />
          <button
            onClick={() => buscarYAgregarDispositivo(barcodeInput)}
            disabled={loadingScan}
            className="bg-[#C2005A] hover:bg-[#A3004C] text-white font-bold px-6 py-3 rounded-2xl text-sm shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loadingScan ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <PlusCircle className="w-4 h-4" />
            )}
            Agregar a Lista
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-rose-100/80 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-rose-100/60 pb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-700 flex items-center gap-2">
            <Boxes className="w-4 h-4 text-[#C2005A]" />
            Lista de Dispositivos a Salir ({itemsEscaneados.length})
          </h3>
          {itemsEscaneados.length > 0 && (
            <button
              onClick={() => setItemsEscaneados([])}
              className="text-xs text-rose-600 hover:underline font-bold cursor-pointer"
            >
              Vaciar Lista
            </button>
          )}
        </div>

        {itemsEscaneados.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs italic font-medium">
            Aún no has agregado ningún producto. Utiliza el escáner para ir sumando items.
          </div>
        ) : (
          <div className="space-y-2">
            {itemsEscaneados.map((item, idx) => (
              <div
                key={item._id || idx}
                className="p-3.5 bg-rose-50/30 hover:bg-rose-50/80 border border-rose-100/80 rounded-2xl flex items-center justify-between transition-all shadow-2xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-xl bg-rose-100 text-[#C2005A] font-extrabold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-mono text-sm font-black text-[#C2005A]">
                      {item.num_serie}
                    </p>
                    <p className="text-xs text-slate-500 font-medium">
                      Categoría: {obtenerNombreCategoria(item.categoria)} | Marca/Modelo:{' '}
                      {item.marca || item.modelo || 'N/A'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleRemoveItem(item._id || item.num_serie)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-100/60 rounded-xl transition-all cursor-pointer"
                  title="Quitar de la lista"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-rose-100/60 flex flex-col sm:flex-row justify-end">
          <button
            onClick={handleConfirmarSalida}
            disabled={loadingScan || itemsEscaneados.length === 0}
            className="w-full sm:w-auto bg-gradient-to-br from-[#C2005A] to-[#8A003E] text-white font-extrabold px-5 py-2.5 sm:px-8 sm:py-3.5 rounded-2xl text-xs sm:text-sm shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loadingScan ? (
              <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
            Confirmar y Registrar Salida
          </button>
        </div>
      </div>
    </div>
  );
};
