import React, { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { UnidadAlmacenamientoItem } from '../../types/inventario';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface DeleteUnidadAlmacenamientoModalProps {
  unidad: UnidadAlmacenamientoItem;
  token: string | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const DeleteUnidadAlmacenamientoModal: React.FC<
  DeleteUnidadAlmacenamientoModalProps
> = ({ unidad, token, onClose, onSuccess, onError }) => {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_URL}/unidades-almacenamiento/${unidad._id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || 'Error al eliminar la unidad');

      onSuccess(
        `Stack de ${unidad.tipo} ${unidad.capacidad} eliminado correctamente.`
      );
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) onError(err.message);
      else onError('Error al eliminar la unidad de almacenamiento');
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
          <h3 className="text-lg font-bold text-slate-800">¿Eliminar Stack?</h3>
          <p className="text-xs text-slate-500 mt-2">
            ¿Estás seguro de que deseas eliminar el stack de{' '}
            <span className="font-bold text-slate-700 uppercase">
              {unidad.tipo} {unidad.capacidad}
            </span>{' '}
            ({unidad.cantidad} unidad{unidad.cantidad === 1 ? '' : 'es'})? Esta
            acción no se puede deshacer.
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
