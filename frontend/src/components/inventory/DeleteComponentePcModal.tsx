import React, { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { ComponentePcItem } from '../../types/inventario';

interface DeleteComponentePcModalProps {
  componente: ComponentePcItem;
  token: string | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const DeleteComponentePcModal: React.FC<DeleteComponentePcModalProps> = ({
  componente,
  token,
  onClose,
  onSuccess,
  onError,
}) => {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    try {
      setLoading(true);
      // Corrección de la URL: de /api/componentes-pc/ a /api/componentes/
      const res = await fetch(`${API_URL}/componentes/${componente._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || 'Error al eliminar el componente de PC');

      onSuccess(`Componente con serie "${componente.num_serie}" eliminado correctamente.`);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) onError(err.message);
      else onError('Error al eliminar el componente');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-rose-100 space-y-4 text-center">
        <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-800">¿Eliminar Componente PC?</h3>
          <p className="text-xs text-slate-500 mt-2">
            ¿Estás seguro de que deseas eliminar el componente <span className="font-bold text-slate-700">{componente.marca} {componente.modelo}</span> (S/N: <span className="font-bold text-red-600">{componente.num_serie}</span>)?
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="w-1/2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-md cursor-pointer flex justify-center items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sí, Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
};