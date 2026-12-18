import React from 'react';
import {
  RotateCcw, X, Camera, CheckCircle2, AlertCircle, Check,
  MapPin, AlertTriangle, XCircle, RefreshCw,
} from 'lucide-react';
import { type SalidaData, type DispositivoData } from '../../types/inventario.ts';
import { obtenerNombreCategoria } from './salidaHelpers.tsx';

interface RetornoModalProps {
  isOpen: boolean;
  salidaEnDevolucion: SalidaData | null;
  dispositivosRestantes: DispositivoData[];
  returnFeedbackMsg: { text: string; type: 'success' | 'error' } | null;

  hasCameraPermission: boolean | null;
  scanning: boolean;
  startCameraStream: () => void;
  stopCameraStream: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  returnInputRef: React.RefObject<HTMLInputElement | null>;

  barcodeReturnInput: string;
  setBarcodeReturnInput: (v: string) => void;
  procesarEscaneoRetorno: (codigo: string) => void;
  abrirModalDecision: (disp: DispositivoData) => void;

  onCerrar: () => void;
  loadingScan: boolean;
  handleGuardarORemoverSalida: () => void;

  // Decisión
  equipoAProcesar: DispositivoData | null;
  setEquipoAProcesar: (d: DispositivoData | null) => void;
  pasoDecision: 'pregunta' | 'instalado' | 'almacen' | 'incidencia' | 'falla-area';
  setPasoDecision: (p: 'pregunta' | 'instalado' | 'almacen' | 'incidencia' | 'falla-area') => void;
  nuevaUbicacionGps: string;
  setNuevaUbicacionGps: (v: string) => void;
  areaAlmacenSeleccionada: string;
  setAreaAlmacenSeleccionada: (v: string) => void;
  tipoIncidencia: 'extraviada' | 'falla';
  setTipoIncidencia: (v: 'extraviada' | 'falla') => void;
  observacionesIncidencia: string;
  setObservacionesIncidencia: (v: string) => void;
  loadingProcesar: boolean;
  handleProcesarProcesamiento: (
    estadoRetornoFinal: 'instalado' | 'devuelto' | 'extraviada' | 'falla',
    ubicacionOArea: string,
    esInstalado: boolean,
    observaciones?: string
  ) => void;
}

export const RetornoModal: React.FC<RetornoModalProps> = ({
  isOpen,
  salidaEnDevolucion,
  dispositivosRestantes,
  returnFeedbackMsg,
  hasCameraPermission,
  scanning,
  startCameraStream,
  stopCameraStream,
  videoRef,
  returnInputRef,
  barcodeReturnInput,
  setBarcodeReturnInput,
  procesarEscaneoRetorno,
  abrirModalDecision,
  onCerrar,
  loadingScan,
  handleGuardarORemoverSalida,
  equipoAProcesar,
  setEquipoAProcesar,
  pasoDecision,
  setPasoDecision,
  nuevaUbicacionGps,
  setNuevaUbicacionGps,
  areaAlmacenSeleccionada,
  setAreaAlmacenSeleccionada,
  tipoIncidencia,
  setTipoIncidencia,
  observacionesIncidencia,
  setObservacionesIncidencia,
  loadingProcesar,
  handleProcesarProcesamiento,
}) => {
  if (!isOpen || !salidaEnDevolucion) return null;

  return (
    <>
      {/* MODAL PRINCIPAL DE RETORNO / SALIDA */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
        <div className="bg-white rounded-3xl border border-rose-100 shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">

          <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100/60 bg-rose-50/40">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-5 h-5 text-[#C2005A]" />
              <h3 className="font-bold text-slate-800 text-base">
                Retorno / Instalación: {salidaEnDevolucion.nombre}
              </h3>
            </div>
            <button
              onClick={onCerrar}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-rose-100/50 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {returnFeedbackMsg && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                  returnFeedbackMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {returnFeedbackMsg.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                )}
                <span>{returnFeedbackMsg.text}</span>
              </div>
            )}

            <div className="space-y-3 bg-rose-50/30 p-4 rounded-2xl border border-rose-100/80">
              <div className="flex justify-between items-center">
                <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  Escanear producto a procesar:
                </span>
                {hasCameraPermission && (
                  <button
                    onClick={scanning ? stopCameraStream : startCameraStream}
                    className="text-[11px] font-bold text-[#C2005A] bg-white px-2.5 py-1 rounded-lg border border-rose-200/60 cursor-pointer flex items-center gap-1 shadow-2xs"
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
                  ref={returnInputRef}
                  type="text"
                  placeholder="Escanea con la pistola USB o escribe el NS..."
                  value={barcodeReturnInput}
                  onChange={(e) => setBarcodeReturnInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      procesarEscaneoRetorno(barcodeReturnInput);
                    }
                  }}
                  className="flex-1 bg-white border border-rose-200/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium outline-none focus:border-[#C2005A]"
                />
                <button
                  onClick={() => procesarEscaneoRetorno(barcodeReturnInput)}
                  className="bg-[#C2005A] hover:bg-[#A3004C] text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow-xs"
                >
                  Procesar
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-slate-600">
                Equipos aún pendientes ({dispositivosRestantes.length}):
              </p>

              {dispositivosRestantes.length === 0 ? (
                <div className="py-6 text-center bg-emerald-50 border border-emerald-200/80 rounded-2xl text-emerald-800 space-y-1">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-xs font-bold">¡Todos los equipos se resolvieron!</p>
                  <p className="text-[11px] text-emerald-600 font-medium">
                    Haz clic en el botón inferior para finalizar la salida y guardarla en el historial.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-52 overflow-y-auto">
                  {dispositivosRestantes.map((disp, i) => (
                    <li
                      key={disp._id || i}
                      onClick={() => abrirModalDecision(disp)}
                      className="bg-slate-50 hover:bg-rose-50/50 p-3 rounded-2xl border border-slate-200/80 hover:border-rose-200 text-xs flex justify-between items-center cursor-pointer transition-all shadow-2xs"
                    >
                      <div>
                        <span className="font-mono text-[#C2005A] font-black block text-sm">
                          {disp.num_serie}
                        </span>
                        <span className="text-slate-400 text-[11px] font-medium">
                          {obtenerNombreCategoria(disp.categoria)}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-rose-600 bg-rose-100/80 px-2.5 py-1 rounded-lg">
                        Haz clic para procesar
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="px-4 py-3 sm:px-6 sm:py-4 border-t border-rose-100/60 bg-rose-50/40 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2">
            <button
              onClick={onCerrar}
              className="w-full sm:w-auto bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-4 py-2 rounded-xl text-xs transition-all cursor-pointer text-center"
            >
              Cancelar / Cerrar
            </button>

            <button
              onClick={handleGuardarORemoverSalida}
              disabled={loadingScan}
              className={`w-full sm:w-auto font-extrabold px-4 py-2.5 sm:px-6 sm:py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-xs flex items-center justify-center gap-2 ${
                dispositivosRestantes.length === 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-[#C2005A] hover:bg-[#A3004C] text-white'
              }`}
            >
              {loadingScan ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : dispositivosRestantes.length === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Finalizar y Mover a Historial
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Guardar Avances
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* VENTANA EMERGENTE (MODAL DECISIÓN AL RETORNAR) */}
      {equipoAProcesar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3.5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-rose-100/80 shadow-2xl max-w-xs sm:max-w-sm w-full max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-150 p-4 sm:p-5 space-y-3.5">

            <div className="flex justify-between items-center border-b border-rose-100/60 pb-2.5 sticky top-0 bg-white z-10">
              <div>
                <span className="text-[9px] uppercase tracking-widest font-extrabold text-slate-400 block leading-tight">
                  Procesando Dispositivo
                </span>
                <h3 className="font-mono text-sm sm:text-base font-black text-[#C2005A] truncate max-w-[200px] sm:max-w-[240px]">
                  {equipoAProcesar.num_serie}
                </h3>
              </div>
              <button
                onClick={() => setEquipoAProcesar(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pasoDecision === 'pregunta' && (
              <div className="space-y-3 py-1">
                <p className="text-xs font-bold text-slate-700 text-center leading-snug">
                  ¿Cuál es el estado o destino final del equipo?
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => setPasoDecision('instalado')}
                    className="bg-emerald-600 active:bg-emerald-700 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-2 rounded-xl text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer shadow-2xs text-center"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Instalado</span>
                  </button>

                  <button
                    onClick={() => setPasoDecision('almacen')}
                    className="bg-slate-700 active:bg-slate-800 hover:bg-slate-800 text-white font-extrabold py-2.5 px-2 rounded-xl text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer shadow-2xs text-center"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>A Almacén</span>
                  </button>

                  <button
                    onClick={() => { setTipoIncidencia('falla'); setPasoDecision('incidencia'); }}
                    className="bg-amber-600 active:bg-amber-700 hover:bg-amber-700 text-white font-extrabold py-2.5 px-2 rounded-xl text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer shadow-2xs text-center"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Con Falla</span>
                  </button>

                  <button
                    onClick={() => { setTipoIncidencia('extraviada'); setPasoDecision('incidencia'); }}
                    className="bg-rose-700 active:bg-rose-800 hover:bg-rose-800 text-white font-extrabold py-2.5 px-2 rounded-xl text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer shadow-2xs text-center"
                  >
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>Extraviado</span>
                  </button>
                </div>
              </div>
            )}

            {pasoDecision === 'instalado' && (
              <div className="space-y-3 animate-in fade-in duration-150">
                <div className="bg-emerald-50/80 border border-emerald-200/80 p-2.5 rounded-xl text-emerald-800 text-[11px] space-y-0.5">
                  <p className="font-extrabold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Ubicación de Instalación
                  </p>
                  <p className="text-[10px] text-emerald-700 font-medium leading-tight">
                    Área = Exterior + Coordenadas GPS.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                    Ubicación / Coordenadas GPS:
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Calle Principal #123, o coordenadas..."
                    value={nuevaUbicacionGps}
                    onChange={(e) => setNuevaUbicacionGps(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 text-xs font-medium outline-none focus:border-[#C2005A] focus:bg-white transition-all"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setPasoDecision('pregunta')}
                    className="w-1/3 bg-slate-100 active:bg-slate-200 hover:bg-slate-200 text-slate-600 font-bold py-2 rounded-lg text-xs transition-all cursor-pointer"
                  >
                    Atrás
                  </button>
                  <button
                    onClick={() => handleProcesarProcesamiento('instalado', nuevaUbicacionGps, true)}
                    disabled={loadingProcesar || !nuevaUbicacionGps.trim()}
                    className="w-2/3 bg-emerald-600 active:bg-emerald-700 hover:bg-emerald-700 text-white font-extrabold py-2 rounded-lg text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                  >
                    {loadingProcesar ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Guardar
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {pasoDecision === 'almacen' && (
              <div className="space-y-3 animate-in fade-in duration-150">
                <p className="text-[11px] font-bold text-slate-600">
                  Selecciona el área de almacén al que reingresa:
                </p>

                <div className="grid grid-cols-1 gap-2">
                  {['Trasplasma', 'Oficina', 'Almacén', 'Bodega de Cristal','Bodega Electrica','Grúa','Centro Estatal','C5i'].map((area) => (
                    <button
                      key={area}
                      onClick={() => setAreaAlmacenSeleccionada(area)}
                      className={`p-2.5 rounded-lg border text-xs font-bold transition-all text-left flex justify-between items-center cursor-pointer ${
                        areaAlmacenSeleccionada === area
                          ? 'border-[#C2005A] bg-rose-50/80 text-[#C2005A]'
                          : 'border-slate-200/80 bg-white text-slate-700 active:bg-slate-50 hover:border-rose-200'
                      }`}
                    >
                      <span>{area}</span>
                      {areaAlmacenSeleccionada === area && (
                        <Check className="w-3.5 h-3.5 text-[#C2005A] shrink-0" />
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setPasoDecision('pregunta')}
                    className="w-1/3 bg-slate-100 active:bg-slate-200 hover:bg-slate-200 text-slate-600 font-bold py-2 rounded-lg text-xs transition-all cursor-pointer"
                  >
                    Atrás
                  </button>
                  <button
                    onClick={() => handleProcesarProcesamiento('devuelto', areaAlmacenSeleccionada, false)}
                    disabled={loadingProcesar || !areaAlmacenSeleccionada}
                    className="w-2/3 bg-[#C2005A] active:bg-[#A3004C] hover:bg-[#A3004C] text-white font-extrabold py-2 rounded-lg text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                  >
                    {loadingProcesar ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Guardar
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {pasoDecision === 'incidencia' && (
              <div className="space-y-3 animate-in fade-in duration-150">
                <div
                  className={`p-2.5 rounded-xl border text-[11px] space-y-0.5 ${
                    tipoIncidencia === 'extraviada'
                      ? 'bg-rose-50/80 border-rose-200/80 text-rose-900'
                      : 'bg-amber-50/80 border-amber-200/80 text-amber-900'
                  }`}
                >
                  <p className="font-extrabold flex items-center gap-1">
                    {tipoIncidencia === 'extraviada' ? (
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    Reportar {tipoIncidencia === 'extraviada' ? 'Extravío' : 'Falla'}
                  </p>
                  <p className="text-[10px] font-medium leading-tight">
                    {tipoIncidencia === 'extraviada'
                      ? 'Área se mantendrá como Exterior.'
                      : 'Ingresa el motivo y continúa para seleccionar el área de destino.'}
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                    Observaciones / Motivo:
                  </label>
                  <textarea
                    placeholder={
                      tipoIncidencia === 'extraviada'
                        ? 'Ej. Extraviado en traslado...'
                        : 'Ej. No enciende / Puerto dañado...'
                    }
                    value={observacionesIncidencia}
                    onChange={(e) => setObservacionesIncidencia(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 text-xs font-medium outline-none focus:border-[#C2005A] focus:bg-white transition-all h-20 resize-none"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setPasoDecision('pregunta')}
                    className="w-1/3 bg-slate-100 active:bg-slate-200 hover:bg-slate-200 text-slate-600 font-bold py-2 rounded-lg text-xs transition-all cursor-pointer"
                  >
                    Atrás
                  </button>
                  <button
                    onClick={() => {
                      if (tipoIncidencia === 'extraviada') {
                        handleProcesarProcesamiento(
                          'extraviada',
                          'Reportado como Extraviado',
                          false,
                          observacionesIncidencia.trim()
                        );
                      } else {
                        setPasoDecision('falla-area');
                      }
                    }}
                    disabled={!observacionesIncidencia.trim()}
                    className={`w-2/3 font-extrabold py-2 rounded-lg text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer text-white shadow-xs ${
                      tipoIncidencia === 'extraviada'
                        ? 'bg-rose-700 active:bg-rose-800 hover:bg-rose-800'
                        : 'bg-amber-600 active:bg-amber-700 hover:bg-amber-700'
                    }`}
                  >
                    {tipoIncidencia === 'extraviada' && loadingProcesar ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {tipoIncidencia === 'extraviada' ? 'Confirmar' : 'Continuar a Área'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {pasoDecision === 'falla-area' && (
              <div className="space-y-3 animate-in fade-in duration-150">
                <div className="bg-amber-50/80 border border-amber-200/80 p-2.5 rounded-xl text-amber-900 text-[11px]">
                  <p className="font-extrabold">Selecciona el área de destino para el equipo con falla:</p>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {['Trasplasma', 'Oficina', 'Almacén', 'Bodega de Cristal','Bodega Electrica'].map((area) => (
                    <button
                      key={area}
                      onClick={() => setAreaAlmacenSeleccionada(area)}
                      className={`p-2.5 rounded-lg border text-xs font-bold transition-all text-left flex justify-between items-center cursor-pointer ${
                        areaAlmacenSeleccionada === area
                          ? 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-slate-200/80 bg-white text-slate-700 active:bg-slate-50 hover:border-amber-200'
                      }`}
                    >
                      <span>{area}</span>
                      {areaAlmacenSeleccionada === area && (
                        <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setPasoDecision('incidencia')}
                    className="w-1/3 bg-slate-100 active:bg-slate-200 hover:bg-slate-200 text-slate-600 font-bold py-2 rounded-lg text-xs transition-all cursor-pointer"
                  >
                    Atrás
                  </button>
                  <button
                    onClick={() =>
                      handleProcesarProcesamiento(
                        'falla',
                        areaAlmacenSeleccionada,
                        false,
                        observacionesIncidencia.trim()
                      )
                    }
                    disabled={loadingProcesar || !areaAlmacenSeleccionada}
                    className="w-2/3 bg-amber-600 active:bg-amber-700 hover:bg-amber-700 text-white font-extrabold py-2 rounded-lg text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                  >
                    {loadingProcesar ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Guardar con Falla
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </>
  );
};
