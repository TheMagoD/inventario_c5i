import React, { useState } from "react";
import { X, Save, AlertCircle } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Interfaz adaptada al Schema de Mongoose de Licencia
import type { LicenciaItem } from "../../types/inventario";

interface EditLicenciaModalProps {
  licencia: LicenciaItem; // <--- Cambiar aquí
  token: string | null;
  onClose: () => void;
  onSuccess: (msg?: string) => void;
  onError?: (msg: string) => void;
}
export const EditLicenciaModal: React.FC<EditLicenciaModalProps> = ({
  licencia,
  token,
  onClose,
  onSuccess,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorLocal, setErrorLocal] = useState("");

  // Estados locales basados únicamente en el Schema de Licencia
  const [numSerie, setNumSerie] = useState(licencia.num_serie || "");
  const [nombre, setNombre] = useState(licencia.nombre || "");
  const [descripcion, setDescripcion] = useState(licencia.descripcion || "");
  const [cantidad, setCantidad] = useState<number | "">(
    licencia.cantidad !== undefined ? licencia.cantidad : 1
  );
  const [estado, setEstado] = useState(licencia.estado || "operativa");
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!numSerie.trim()) {
      setErrorLocal("El número de serie es obligatorio.");
      return;
    }

    setSubmitting(true);
    setErrorLocal("");

    const payload = {
      num_serie: numSerie.trim(),
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      cantidad: cantidad === "" ? 0 : Number(cantidad),
      estado,
    };

    try {
      const res = await fetch(`${API_URL}/licencia/${licencia._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.mensaje || "Error al actualizar la licencia");
      }

      onSuccess(`Licencia S/N: ${numSerie} actualizada correctamente.`);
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
            Editar Licencia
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
              placeholder="Ej. LIC-2024-001"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Nombre de Licencia
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Office 365, Antivirus, etc."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Cantidad
              </label>
              <input
                type="number"
                min="0"
                value={cantidad}
                onChange={(e) =>
                  setCantidad(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="Ej. 10"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Estado *
            </label>
            <select
              value={estado}
              onChange={(e) =>
                setEstado(e.target.value as "operativa" | "falla" | "extraviada")
              }
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block capitalize"
              required
            >
              <option value="operativa">Operativa</option>
              <option value="falla">Falla</option>
              <option value="extraviada">Extraviada</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Descripción
            </label>
            <textarea
              rows={3}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Detalles sobre el alcance o uso de la licencia..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#C2005A] transition-colors"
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