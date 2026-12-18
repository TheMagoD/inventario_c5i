import React, { useState, useEffect, useMemo } from "react";
import { X, Save, AlertCircle, FileText } from "lucide-react";
import {
  AREAS_OPCIONES,
  TIPOS_CAMARA_OPCIONES,
  ADQUISICION_OPCIONES,
  ESTADO_OPCIONES,
  COLORES_CAMARA_OPCIONES,
  type CamaraItem,
} from "../../types/inventario";
import { opcionesConValorActual } from "../../utils/catalogos";
import { CoordinateInput } from "../common/CoordinateInput";
import { NotaInput } from "../common/NotaInput";
import { ColorCamaraDot } from "./ColorCamaraDot";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface EditCamaraModalProps {
  camara: CamaraItem;
  token: string | null;
  onClose: () => void;
  onSuccess: () => void;
  onError: (msg: string) => void;
}

export const EditCamaraModal: React.FC<EditCamaraModalProps> = ({
  camara,
  token,
  onClose,
  onSuccess,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorLocal, setErrorLocal] = useState("");

  const [numSerie, setNumSerie] = useState(camara.num_serie || "");
  const [marca, setMarca] = useState(camara.marca || "");
  const [modelo, setModelo] = useState(camara.modelo || "");
  const [color, setColor] = useState(camara.color || "");
  const [tipo, setTipo] = useState(camara.tipo || TIPOS_CAMARA_OPCIONES[0]);
  const [adquisicion, setAdquisicion] = useState(camara.adquisicion || "");
  const [area, setArea] = useState(camara.area || AREAS_OPCIONES[0]);
  const [estado, setEstado] = useState(camara.estado || "operativa");
  const [ubicacion, setUbicacion] = useState(camara.ubicacion && camara.ubicacion !== "N/A" ? camara.ubicacion : "");
  const [anio, setAnio] = useState<number>(
    camara.anio_adquisicion || new Date().getFullYear()
  );
  const [observaciones, setObservaciones] = useState(
    (camara as any).observaciones || ""
  );

  const aniosOpciones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear; y >= currentYear - 20; y--) {
      years.push(y);
    }
    return years;
  }, []);

  // Manejar cambio de área: Si no es Exterior, rellenar ubicación con N/A
  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newArea = e.target.value;
    setArea(newArea);
    // Al cambiar de área se limpia el campo (coordenadas o nota) para capturarlo de nuevo
    setUbicacion("");
  };

  useEffect(() => {
    if (estado === "operativa") {
      setObservaciones("");
    }
  }, [estado]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (area === "Exterior" && (!ubicacion || ubicacion === "N/A" || !ubicacion.trim())) {
      setErrorLocal("Las coordenadas son requeridas cuando está en Exterior.");
      return;
    }

    setSubmitting(true);
    setErrorLocal("");

    const payload = {
      num_serie: numSerie,
      marca,
      modelo,
      color: color || "",
      tipo,
      adquisicion,
      area,
      ubicacion: ubicacion.trim() ? ubicacion.trim() : "N/A",
      anio_adquisicion: Number(anio),
      estado,
      observaciones: observaciones.trim(),
    };

    try {
      const res = await fetch(`${API_BASE_URL}/camaras/${camara._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.mensaje || "Error al actualizar la cámara");
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorLocal(err.message);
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
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            Editar Cámara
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
              Nº de Serie *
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

          <div>
            <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-2">
              Color
              <span className="text-slate-400 font-normal">(opcional)</span>
              <ColorCamaraDot color={color} />
            </label>
            <select
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
            >
              <option value="">Sin especificar</option>
              {COLORES_CAMARA_OPCIONES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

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
                {TIPOS_CAMARA_OPCIONES.map((item) => (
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
              {(ESTADO_OPCIONES || ["operativa", "falla", "extraviada"]).map(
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
              disabled={estado === "operativa"}
              placeholder={
                estado === "operativa"
                  ? "Las cámaras operativas no requieren observaciones..."
                  : "Describe la falla detectada o el detalle del estado..."
              }
              className={`w-full px-3 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#C2005A] transition-colors ${estado === "falla"
                ? "bg-amber-50/50 border-amber-300 text-slate-800"
                : estado === "operativa"
                  ? "bg-slate-100/70 border-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-slate-50 border-slate-200"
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
              {submitting ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};