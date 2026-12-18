import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Laptop, Monitor, Cpu, RadioTower, Network, MapPin, Server, ChevronRight, Edit3, Trash2, Loader2, Key, HardDrive } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CategoryCardProps {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  ruta: string;
  canEditOrDelete?: boolean; // Controla si se permiten las opciones de edición/eliminación
  onCategoryUpdated?: () => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  id,
  nombre,
  descripcion,
  icono,
  ruta,
  canEditOrDelete = false,
  onCategoryUpdated,
}) => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const isAdmin = user?.rol === 'admin';

  // Estados locales para los modales de edición y eliminación
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Estados del formulario de edición
  const [editNombre, setEditNombre] = useState(nombre);
  const [editDescripcion, setEditDescripcion] = useState(descripcion);
  const [editIcono] = useState(icono);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Selección dinámica de icono de Lucide
  const renderIcon = () => {
    switch (icono?.toLowerCase().trim()) {
      case 'camera':
        return <Camera className="w-8 h-8 text-[#C2005A]" />;
      case 'laptop':
        return <Laptop className="w-8 h-8 text-[#C2005A]" />;
      case 'monitor':
        return <Monitor className="w-8 h-8 text-[#C2005A]" />;
      case 'server':
      case 'servidor':
      case 'servidores':
        return <Server className="w-8 h-8 text-[#C2005A]" />;
      case 'network':
      case 'switch':
        return <Network className="w-8 h-8 text-[#C2005A]" />;
      case 'link':
      case 'antenna':
      case 'radio-tower':
        return <RadioTower className="w-8 h-8 text-[#C2005A]" />;
      case 'phone-call':
      case 'key':
        return <Key className="w-8 h-8 text-[#C2005A]" />;
      case 'map-pin':
      case 'poste':
      case 'postes':
        return <MapPin className="w-8 h-8 text-[#C2005A]" />;
      case 'hard-drive':
      case 'disco':
      case 'almacenamiento':
        return <HardDrive className="w-8 h-8 text-[#C2005A]" />;
      case 'cpu':
        return <Cpu className="w-8 h-8 text-[#C2005A]" />;
      default:
        return <Cpu className="w-8 h-8 text-[#C2005A]" />;
    }
  };

  // Petición para actualizar la categoría
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      await axios.put(
        `${API_URL}/categorias/${id}`,
        { nombre: editNombre, descripcion: editDescripcion, icono: editIcono },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsEditModalOpen(false);
      if (onCategoryUpdated) onCategoryUpdated();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.mensaje || 'Error al actualizar la categoría');
      } else {
        setError('Ocurrió un error inesperado');
      }
    } finally {
      setLoading(false);
    }
  };

  // Petición para eliminar la categoría
  const handleDeleteConfirm = async () => {
    try {
      setLoading(true);
      await axios.delete(`${API_URL}/categorias/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIsDeleteModalOpen(false);
      if (onCategoryUpdated) onCategoryUpdated();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.mensaje || 'Error al eliminar la categoría');
      } else {
        setError('Ocurrió un error inesperado');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="group relative bg-white rounded-3xl p-6 border border-rose-100 shadow-sm hover:shadow-xl hover:border-rose-200 transition-all duration-300 flex flex-col justify-between">
        
        {/* Solo se muestran si el usuario es admin Y se permite explícitamente */}
        {isAdmin && canEditOrDelete && (
          <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsEditModalOpen(true);
              }}
              className="p-1.5 text-slate-400 hover:text-[#C2005A] hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              title="Editar Categoría"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsDeleteModalOpen(true);
              }}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              title="Eliminar Categoría"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="space-y-4 cursor-pointer" onClick={() => navigate(ruta)}>
          <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            {renderIcon()}
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800 group-hover:text-[#C2005A] transition-colors">
              {nombre}
            </h3>
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
              {descripcion}
            </p>
          </div>
        </div>

        <div 
          onClick={() => navigate(ruta)}
          className="mt-6 pt-4 border-t border-rose-50 flex items-center justify-between text-xs font-semibold text-[#C2005A] cursor-pointer"
        >
          <span>Gestionar Inventario</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>

      {/* MODAL DE EDICIÓN */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-xl border border-rose-100 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-slate-800">Editar Categoría</h3>
            
            {error && <p className="text-xs text-red-500 bg-red-50 p-2.5 rounded-xl">{error}</p>}

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Nombre</label>
                <input
                  type="text"
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Descripción</label>
                <textarea
                  value={editDescripcion}
                  onChange={(e) => setEditDescripcion(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] resize-none h-20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-xl bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE ELIMINACIÓN */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-xl border border-rose-100 space-y-4 animate-in fade-in zoom-in-95 duration-200 text-center">
            <h3 className="text-base font-bold text-slate-800">¿Eliminar Categoría?</h3>
            <p className="text-xs text-slate-500">
              Estás a punto de eliminar <span className="font-semibold text-slate-700">{nombre}</span>. Esta acción no se puede deshacer.
            </p>

            {error && <p className="text-xs text-red-500 bg-red-50 p-2.5 rounded-xl">{error}</p>}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleDeleteConfirm}
                className="flex-1 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
