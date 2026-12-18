import React, { useState } from "react";
import { X, Plus } from "lucide-react";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";

// Ajusta según la URL base de tu backend Express
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCategoryCreated: () => void;
}

export const CreateCategoryModal: React.FC<CreateCategoryModalProps> = ({
  isOpen,
  onClose,
  onCategoryCreated,
}) => {
  const { token } = useAuth();
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [icono, setIcono] = useState("layers");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    try {
      setSubmitting(true);
      setErrorMsg(null);

      // 1. Cuerpo de la petición (body)
      const bodyData = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        icono: icono || "layers",
        dispositivos: [],
      };

      // 2. Configuración de la petición (headers)
      const config = {
        headers: {
          Authorization: `Bearer ${token}`
        },
      };

      // Pasa la config como TERCER argumento
      await axios.post(`${API_URL}/categorias`, bodyData, config);

      // Limpiar campos, notificar al padre y cerrar modal
      setNombre("");
      setDescripcion("");
      setIcono("layers");
      onCategoryCreated();
      onClose();
    } catch (error: any) {
      console.error("Error al crear categoría:", error);
      setErrorMsg(
        error.response?.data?.mensaje || "Ocurrió un error al guardar la categoría"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-rose-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Encabezado del Modal */}
        <div className="flex items-center justify-between p-4 border-b border-rose-100 bg-rose-50/50">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#C2005A]" />
            Crear Nueva Categoría
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-100 border border-rose-200 text-rose-700 text-xs rounded-xl">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre de la categoría *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Servidores, Impresoras, Switches..."
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#C2005A] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Descripción
            </label>
            <textarea
              rows={3}
              placeholder="Descripción opcional de la categoría..."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#C2005A] transition-colors resize-none"
            />
          </div>


          {/* Botones de Acción */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#C2005A] to-[#8A003E] hover:opacity-95 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Guardando..." : "Guardar Categoría"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};