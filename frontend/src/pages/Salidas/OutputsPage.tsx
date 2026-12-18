import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ListFilter, PlusCircle, History, PackageCheck,
} from 'lucide-react';

import { useSalidas } from './UseSalidas.tsx';
import { SalidasActivasTab } from './Salidasactivastab.tsx';
import { NuevaSalidaTab } from './Nuevasalidatab.tsx';
import { HistorialTab } from './Historialtab.tsx';
import { DetalleSalidaModal } from './Detallesalidamodal.tsx';
import { RetornoModal } from './Retornomodal.tsx';
import { DuplicadosModal } from './DuplicadosModal.tsx';
import { EditarSalidaModal } from './EditarSalidaModal.tsx';


export const OutputsPage: React.FC = () => {
  const navigate = useNavigate();
  const s = useSalidas();

  return (
    <div className="min-h-screen bg-slate-50/80 text-slate-800 p-4 sm:p-6 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header Superior */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-3xl border border-rose-100/80 shadow-xs">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => {
                s.stopCameraStream();
                navigate('/dashboard');
              }}
              className="flex items-center gap-2 text-[#C2005A] font-semibold bg-rose-50 hover:bg-rose-100/80 p-2.5 rounded-2xl text-sm transition-all cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-black text-slate-800 flex items-center gap-2.5 tracking-tight">
                <PackageCheck className="w-6 h-6 text-[#C2005A]" />
                Módulo de Salidas
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Control preciso de registros, retornos e incidencias de almacén.
              </p>
            </div>
          </div>

          <div className="flex bg-rose-50/60 p-1.5 rounded-2xl border border-rose-100/60 w-full sm:w-auto">
            <button
              onClick={() => {
                s.stopCameraStream();
                s.setActiveTab('activas');
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${s.activeTab === 'activas'
                ? 'bg-white text-[#C2005A] shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              <ListFilter className="w-4 h-4" />
              Activas ({s.salidasActivas.length})
            </button>

            <button
              onClick={() => s.setActiveTab('nueva')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${s.activeTab === 'nueva'
                ? 'text-[#C2005A] shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              <PlusCircle className="w-4 h-4" />
              Nueva Salida
              {(s.itemsEscaneados.length > 0 || s.nombreSalida.trim() || s.personalResponsable.length > 0) && s.activeTab !== 'nueva' && (
                <span className="w-2 h-2 rounded-full bg-amber-500" title="Hay cambios sin guardar" />
              )}
            </button>

            <button
              onClick={() => s.setActiveTab('historial')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${s.activeTab === 'historial'
                ? 'bg-white text-[#C2005A] shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              <History className="w-4 h-4" />
              Historial
            </button>
          </div>
        </div>

        {/* PESTAÑA 1: SALIDAS ACTIVAS */}
        {s.activeTab === 'activas' && (
          <SalidasActivasTab
            loadingSalidas={s.loadingSalidas}
            searchActivas={s.searchActivas}
            setSearchActivas={s.setSearchActivas}
            fetchSalidasActivas={s.fetchSalidasActivas}
            salidasFiltradas={s.salidasFiltradas}
            salidasPaginadas={s.salidasPaginadas}
            paginaActivas={s.paginaActivas}
            setPaginaActivas={s.setPaginaActivas}
            totalPaginasActivas={s.totalPaginasActivas}
            abrirDetalleModal={s.abrirDetalleModal}
            abrirModalRetorno={s.abrirModalRetorno}
            abrirEdicionSalida={s.abrirEdicionSalida}
          />
        )}

        {/* PESTAÑA 2: NUEVA SALIDA */}
        {s.activeTab === 'nueva' && (
          <NuevaSalidaTab
            successMsg={s.successMsg}
            borradorRecuperado={s.borradorRecuperado}
            setBorradorRecuperado={s.setBorradorRecuperado}
            descartarBorrador={s.descartarBorrador}
            errorMsg={s.errorMsg}
            setErrorMsg={s.setErrorMsg}
            nombreSalida={s.nombreSalida}
            setNombreSalida={s.setNombreSalida}
            personalResponsable={s.personalResponsable}
            personaSeleccionadaNueva={s.personaSeleccionadaNueva}
            setPersonaSeleccionadaNueva={s.setPersonaSeleccionadaNueva}
            agregarPersonaNuevaSalida={s.agregarPersonaNuevaSalida}
            quitarPersonaNuevaSalida={s.quitarPersonaNuevaSalida}
            hasCameraPermission={s.hasCameraPermission}
            scanning={s.scanning && !s.salidaEditando}
            startCameraStream={s.startCameraStream}
            stopCameraStream={s.stopCameraStream}
            videoRef={s.videoRef}
            searchInputRef={s.searchInputRef}
            barcodeInput={s.barcodeInput}
            setBarcodeInput={s.setBarcodeInput}
            loadingScan={s.loadingScan}
            buscarYAgregarDispositivo={s.buscarYAgregarDispositivo}
            itemsEscaneados={s.itemsEscaneados}
            setItemsEscaneados={s.setItemsEscaneados}
            handleRemoveItem={s.handleRemoveItem}
            handleConfirmarSalida={s.handleConfirmarSalida}
          />
        )}

        {/* PESTAÑA 3: HISTORIAL DE SALIDAS COMPLETADAS */}
        {s.activeTab === 'historial' && (
          <HistorialTab
            loadingHistorial={s.loadingHistorial}
            searchHistorial={s.searchHistorial}
            setSearchHistorial={s.setSearchHistorial}
            fechaInicioHistorial={s.fechaInicioHistorial}
            setFechaInicioHistorial={s.setFechaInicioHistorial}
            fechaFinHistorial={s.fechaFinHistorial}
            setFechaFinHistorial={s.setFechaFinHistorial}
            fetchHistorial={s.fetchHistorial}
            expandedHistorialId={s.expandedHistorialId}
            setExpandedHistorialId={s.setExpandedHistorialId}
            historialFiltrado={s.historialFiltrado}
            historialPaginado={s.historialPaginado}
            paginaHistorial={s.paginaHistorial}
            setPaginaHistorial={s.setPaginaHistorial}
            totalPaginasHistorial={s.totalPaginasHistorial}
          />
        )}

      </div>

      {/* MODAL DE RETORNO / DEVOLUCIÓN (incluye el sub-modal de decisión) */}
      <RetornoModal
        isOpen={s.isReturnModalOpen}
        salidaEnDevolucion={s.salidaEnDevolucion}
        dispositivosRestantes={s.dispositivosRestantes}
        returnFeedbackMsg={s.returnFeedbackMsg}
        hasCameraPermission={s.hasCameraPermission}
        scanning={s.scanning}
        startCameraStream={s.startCameraStream}
        stopCameraStream={s.stopCameraStream}
        videoRef={s.videoRef}
        returnInputRef={s.returnInputRef}
        barcodeReturnInput={s.barcodeReturnInput}
        setBarcodeReturnInput={s.setBarcodeReturnInput}
        procesarEscaneoRetorno={s.procesarEscaneoRetorno}
        abrirModalDecision={s.abrirModalDecision}
        onCerrar={s.cerrarModalRetorno}
        loadingScan={s.loadingScan}
        handleGuardarORemoverSalida={s.handleGuardarORemoverSalida}
        equipoAProcesar={s.equipoAProcesar}
        setEquipoAProcesar={s.setEquipoAProcesar}
        pasoDecision={s.pasoDecision}
        setPasoDecision={s.setPasoDecision}
        nuevaUbicacionGps={s.nuevaUbicacionGps}
        setNuevaUbicacionGps={s.setNuevaUbicacionGps}
        areaAlmacenSeleccionada={s.areaAlmacenSeleccionada}
        setAreaAlmacenSeleccionada={s.setAreaAlmacenSeleccionada}
        tipoIncidencia={s.tipoIncidencia}
        setTipoIncidencia={s.setTipoIncidencia}
        observacionesIncidencia={s.observacionesIncidencia}
        setObservacionesIncidencia={s.setObservacionesIncidencia}
        loadingProcesar={s.loadingProcesar}
        handleProcesarProcesamiento={s.handleProcesarProcesamiento}
      />

      {/* VENTANA DE EDICIÓN DE UNA SALIDA ACTIVA */}
      <EditarSalidaModal
        salida={s.salidaEditando}
        edicionRecuperada={s.edicionRecuperada}
        setEdicionRecuperada={s.setEdicionRecuperada}
        nombre={s.edicionNombre}
        setNombre={s.setEdicionNombre}
        personal={s.edicionPersonal}
        personaSeleccionada={s.edicionPersonaSeleccionada}
        setPersonaSeleccionada={s.setEdicionPersonaSeleccionada}
        agregarPersona={s.agregarPersonaEdicion}
        quitarPersona={s.quitarPersonaEdicion}
        hasCameraPermission={s.hasCameraPermission}
        scanning={s.scanning}
        startCameraStream={s.startCameraStream}
        stopCameraStream={s.stopCameraStream}
        videoRef={s.videoRef}
        inputRef={s.edicionInputRef}
        barcode={s.edicionBarcode}
        setBarcode={s.setEdicionBarcode}
        loadingScan={s.loadingScan}
        buscarYAgregar={(codigo) => s.buscarYAgregarDispositivo(codigo, 'edicion')}
        items={s.edicionItems}
        quitarItem={s.quitarItemEdicion}
        error={s.edicionError}
        setError={s.setEdicionError}
        loadingGuardar={s.loadingEdicion}
        onGuardar={s.handleGuardarEdicion}
        onCerrar={s.cerrarEdicion}
      />

      {/* MODAL DE DETALLE DE SALIDA (dispositivos + personal responsable) */}
      <DetalleSalidaModal
        salida={s.salidaDetalleModal}
        onCerrar={s.cerrarDetalleModal}
      />

      {/* MODAL PARA RESOLVER NÚMEROS DE SERIE DUPLICADOS */}
      <DuplicadosModal
        coincidencias={s.coincidenciasDuplicadas}
        onCerrar={() => s.setCoincidenciasDuplicadas([])}
        onSeleccionar={(disp) => {
          if (s.isReturnModalOpen) {
            s.abrirModalDecision(disp);
          } else if (s.salidaEditando) {
            s.seleccionarYAgregarEquipo(disp, 'edicion');
          } else {
            s.seleccionarYAgregarEquipo(disp);
          }
          s.setCoincidenciasDuplicadas([]);
        }}
      />

    </div>
  );
};

export default OutputsPage;
