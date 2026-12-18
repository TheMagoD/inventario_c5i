import React, { useState, useMemo } from "react";
import { X, Save, AlertCircle } from "lucide-react";
import type { UnidadAlmacenamientoItem } from "../../types/inventario";
import { opcionesConValorActual } from "../../utils/catalogos";
import {
  AREAS_OPCIONES,
  ADQUISICION_OPCIONES,
  TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES,
  CAPACIDADES_ALMACENAMIENTO_OPCIONES,
} from "../../types/inventario";
import { CoordinateInput } from "../common/CoordinateInput";
import { NotaInput } from "../common/NotaInput";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface EditUnidadAlmacenamientoModalProps {
  unidad: UnidadAlmacenamientoItem;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
  onError: (msg: string) => void;
}

export const EditUnidadAlmacenamientoModal: React.FC<
  EditUnidadAlmacenamientoModalProps
> = ({ unidad, token, onClose, onSuccess, onError }) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorLocal, setErrorLocal] = useState("");

  const [tipo, setTipo] = useState<string>(
    unidad.tipo || TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES[0]
  );
  const [capacidad, setCapacidad] = useState<string>(
    unidad.capacidad || CAPACIDADES_ALMACENAMIENTO_OPCIONES[0]
  );
  const [marca, setMarca] = useState(unidad.marca || "");
  const [modelo, setModelo] = useState(unidad.modelo || "");
  // Edición directa: aquí se puede escribir la cantidad exacta de golpe,
  // a diferencia de los botones +/-1 rápidos de la tabla.
  const [cantidad, setCantidad] = useState<number>(unidad.cantidad ?? 0);
  const [adquisicion, setAdquisicion] = useState<string>(
    unidad.adquisicion || ADQUISICION_OPCIONES[0]
  );
  const [anio, setAnio] = useState<number>(
    unidad.anio_adquisicion || new Date().getFullYear()
  );
  const [area, setArea] = useState<string>(unidad.area || AREAS_OPCIONES[0]);
  const [ubicacion, setUbicacion] = useState(unidad.ubicacion && unidad.ubicacion !== "N/A" ? unidad.ubicacion : "");
  const [observaciones, setObservaciones] = useState(unidad.observaciones || "");

  const aniosOpciones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2000;
    const years = [];
    for (let y = currentYear; y >= startYear; y--) {
      years.push(y);
    }
    return years;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cantidad < 0) {
      setErrorLocal("La cantidad no puede ser negativa.");
      return;
    }

    setSubmitting(true);
    setErrorLocal("");

    const payload = {
      tipo,
      capacidad,
      marca: marca.trim(),
      modelo: modelo.trim(),
      cantidad: Number(cantidad),
      adquisicion,
      anio_adquisicion: Number(anio),
      area,
      ubicacion: ubicacion.trim() ? ubicacion.trim() : "N/A",
      observaciones: observaciones.trim(),
    };

    try {
      const res = await fetch(
        `${API_URL}/unidades-almacenamiento/${unidad._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.mensaje || "Error al actualizar la unidad");

      onSuccess();
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorLocal(err.message);
        onError(err.message);
      } else {
        setErrorLocal("Error al conectar con el servidor");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-rose-100 space-y-4 relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-rose-100 pb-3">
          <h2 className="text-base font-bold text-slate-800">
            Editar Unidad de Almacenamiento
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
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Tipo *
              </label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                required
              >
                {TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Capacidad *
              </label>
              <select
                value={capacidad}
                onChange={(e) => setCapacidad(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                required
              >
                {CAPACIDADES_ALMACENAMIENTO_OPCIONES.map((item) => (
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
                Marca (opcional)
              </label>
              <input
                type="text"
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                placeholder="Ej. Synology"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Modelo (opcional)
              </label>
              <input
                type="text"
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                placeholder="Ej. HAT3300"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Cantidad *
            </label>
            <input
              type="number"
              min={0}
              value={cantidad}
              onChange={(e) => setCantidad(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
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

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Área *
            </label>
            <select
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setUbicacion("");
              }}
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

          {area === "Exterior" ? (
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
              Observaciones
            </label>
            <textarea
              rows={3}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] resize-none"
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
              {submitting ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
