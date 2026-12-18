import React, { useState, useEffect, useMemo } from 'react';
import { X, Save, AlertCircle, FileText } from 'lucide-react';
import type { ComponentePcItem } from '../../types/inventario';
import {
  AREAS_OPCIONES,
  TIPOS_COMPONENTE_PC_OPCIONES,
  ADQUISICION_OPCIONES,
  ESTADO_OPCIONES,
} from '../../types/inventario';
import { CoordinateInput } from '../common/CoordinateInput';
import { NotaInput } from '../common/NotaInput';
import { opcionesConValorActual } from '../../utils/catalogos';
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface EditComponentePcModalProps {
  componente: ComponentePcItem;
  token: string | null;
  onClose: () => void;
  onSuccess: (msg?: string) => void;
  onError: (msg: string) => void;
}

export const EditComponentePcModal: React.FC<EditComponentePcModalProps> = ({
  componente,
  token,
  onClose,
  onSuccess,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorLocal, setErrorLocal] = useState('');

  const [numSerie, setNumSerie] = useState(componente.num_serie || '');
  const [componenteTipo, setComponenteTipo] = useState<string>(
    componente.componente || TIPOS_COMPONENTE_PC_OPCIONES[0]
  );
  const [marca, setMarca] = useState(componente.marca || '');
  const [modelo, setModelo] = useState(componente.modelo || '');
  const [adquisicion, setAdquisicion] = useState<string>(
    componente.adquisicion || ''
  );
  const [anio, setAnio] = useState<number>(
    componente.anio_adquisicion || new Date().getFullYear()
  );
  const [area, setArea] = useState<string>(
    componente.area || AREAS_OPCIONES[0]
  );
  const [ubicacion, setUbicacion] = useState(componente.ubicacion && componente.ubicacion !== "N/A" ? componente.ubicacion : "");
  const [estado, setEstado] = useState<string>(
    (componente as any).estado || 'operativa'
  );
  const [observaciones, setObservaciones] = useState<string>(
    (componente as any).observaciones || ''
  );

  const aniosOpciones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear; y >= currentYear - 20; y--) {
      years.push(y);
    }
    return years;
  }, []);

  // Limpia el campo observaciones automáticamente al cambiar a "operativa"
  useEffect(() => {
    if (estado === 'operativa') {
      setObservaciones('');
    }
  }, [estado]);

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newArea = e.target.value;
    setArea(newArea);
    // Al cambiar de área se limpia el campo (coordenadas o nota) para capturarlo de nuevo
    setUbicacion("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (area === 'Exterior' && !ubicacion.trim()) {
      setErrorLocal(
        'Las coordenadas son requeridas cuando el componente está en Exterior.'
      );
      return;
    }

    setSubmitting(true);
    setErrorLocal('');

    const payload = {
      num_serie: numSerie,
      componente: componenteTipo,
      marca,
      modelo,
      adquisicion,
      anio_adquisicion: Number(anio),
      area,
      ubicacion: ubicacion.trim() ? ubicacion.trim() : "N/A",
      estado,
      observaciones: observaciones.trim(),
    };

    try {
      const res = await fetch(
        `${API_URL}/componentes/${componente._id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.mensaje || 'Error al actualizar componente de PC'
        );

      onSuccess(`Componente S/N: ${numSerie} actualizado correctamente.`);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorLocal(err.message);
      } else {
        setErrorLocal('Error de servidor al actualizar componente');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-rose-100 space-y-4 relative max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center border-b border-rose-100 pb-3">
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            Editar Componente PC
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorLocal && (
          <div className="p-3 bg-red-500/10 border border-red-200 text-red-600 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorLocal}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Número de Serie *
            </label>
            <input
              type="text"
              value={numSerie}
              onChange={(e) => setNumSerie(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Marca *
              </label>
              <input
                type="text"
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Modelo *
              </label>
              <input
                type="text"
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Tipo de Componente *
              </label>
              <select
                value={componenteTipo}
                onChange={(e) => setComponenteTipo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                required
              >
                {TIPOS_COMPONENTE_PC_OPCIONES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Adquisición *
              </label>
              <select
                value={adquisicion}
                onChange={(e) => setAdquisicion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                required
              >
                <option value="" disabled>
                  Seleccionar
                </option>
                {opcionesConValorActual(ADQUISICION_OPCIONES, adquisicion).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Área *
              </label>
              <select
                value={area}
                onChange={handleAreaChange}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                required
              >
                {AREAS_OPCIONES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Año Adquisición *
              </label>
              <select
                value={anio}
                onChange={(e) => setAnio(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] font-medium"
                required
              >
                {aniosOpciones.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {area === "Exterior" || area === "C5i" ? (
            <CoordinateInput
              value={ubicacion}
              onChange={(val) => setUbicacion(val)}
              required={true}
            />
          ) : (
            <NotaInput value={ubicacion} onChange={(val) => setUbicacion(val)} />
          )}

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Estado Operativo *
            </label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block capitalize"
              required
            >
              {(ESTADO_OPCIONES || ['operativa', 'falla', 'extraviada']).map(
                (opc) => (
                  <option key={opc} value={opc}>
                    {opc.charAt(0).toUpperCase() + opc.slice(1)}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#C2005A]" />
              Observaciones / Detalles del Reporte
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={estado === 'operativa'}
              placeholder={
                estado === 'operativa'
                  ? 'Los componentes operativos no requieren observaciones...'
                  : 'Describe la falla detectada o el detalle del estado...'
              }
              className={`w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#C2005A] transition-colors ${estado === 'falla'
                ? 'bg-amber-50/50 border-amber-300 text-slate-800'
                : estado === 'operativa'
                  ? 'bg-slate-100/70 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-50 border-slate-200'
                }`}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};