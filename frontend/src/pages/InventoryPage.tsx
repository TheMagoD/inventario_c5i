import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Layers, Plus, FolderPlus, Search, X } from "lucide-react";
import { CategoryCard } from "../components/inventory/CategoryCard";
import { CreateCategoryModal } from "../components/inventory/CreateCategoryModal";
import { useAuth } from "../context/AuthContext";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CategoriaBackend {
  _id: string;
  nombre: string;
  descripcion?: string;
  icono?: string;
}

export const InventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const auth = useAuth();
  const isAdmin = auth?.user?.rol === "admin";

  // Categorías principales / estáticas (sin botones de edición/eliminación)
  const categoriasEstaticas = [
    { id: "1", nombre: "Cámaras", descripcion: "Cámaras de videovigilancia", icono: "camera", ruta: "/inventory/camaras" },
    { id: "2", nombre: "Periféricos", descripcion: "Mouse, Monitor, Teclado, ...", icono: "monitor", ruta: "/inventory/componentes-pc" },
    { id: "3", nombre: "Enlaces", descripcion: "Enlaces de red y conectividad", icono: "antenna", ruta: "/inventory/enlaces" },
    { id: "4", nombre: "Licencias", descripcion: "Registro e inventario general de licencias de software y accesos", icono: "Key", ruta: "/inventory/licencias" },
    { id: "5", nombre: "Almacenamiento", descripcion: "Discos, memorias y unidades por tipo y capacidad", icono: "hard-drive", ruta: "/inventory/unidades-almacenamiento" },
    { id: "6", nombre: "Postes (PMI)", descripcion: "Postes de soporte para instalaciones", icono: "map-pin", ruta: "/inventory/postes" },
    { id: "7", nombre: "CPU", descripcion: "Registro e inventario general de CPU", icono: "cpu", ruta: "/inventory/cpu" },
    { id: "8", nombre: "Switches", descripcion: "Conmutadores de red y conectividad", icono: "network", ruta: "/inventory/switches" },
  ];

  const [nuevasCategorias, setNuevasCategorias] = useState<CategoriaBackend[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const fetchCategorias = async () => {
    try {
      setLoading(true);

      // 1. Obtener el token de autenticación
      const token = localStorage.getItem("token"); // Ajusta la clave si en tu proyecto se llama diferente (ej: 'auth_token')

      // 2. Enviar el token en las cabeceras de la petición
      const res = await axios.get(`${API_URL}/categorias`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (Array.isArray(res.data)) {
        setNuevasCategorias(res.data);
      } else {
        setNuevasCategorias([]);
      }
    } catch (error) {
      console.error("Error al obtener las categorías dinámicas:", error);
      setNuevasCategorias([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategorias();
  }, []);

  const categoriasFiltradas = nuevasCategorias.filter((cat) =>
    cat.nombre.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-4 sm:p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* ENCABEZADO */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-rose-100 shadow-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="p-2 bg-rose-50 hover:bg-rose-100 text-[#C2005A] rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#C2005A]" />
                Categorías de Inventario
              </h1>
              <p className="text-xs text-slate-500">
                Selecciona una categoría para gestionar sus componentes
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-gradient-to-r from-[#C2005A] to-[#8A003E] hover:opacity-95 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva Categoría
            </button>
          )}
        </header>

        {/* SECCIÓN 1: CATEGORÍAS PRINCIPALES (SIN OPCIONES DE EDICIÓN / ELIMINACIÓN) */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
            Categorías Principales
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categoriasEstaticas.map((cat) => (
              <CategoryCard
                key={cat.id}
                id={cat.id}
                nombre={cat.nombre}
                descripcion={cat.descripcion}
                icono={cat.icono}
                ruta={cat.ruta}
              // No se pasa canEditOrDelete, por lo que nunca mostrará los botones
              />
            ))}
          </div>
        </section>

        {/* SECCIÓN 2: NUEVAS CATEGORÍAS CREADAS (CON OPCIONES DE EDICIÓN / ELIMINACIÓN FUNCIONALES) */}
        <section className="space-y-4 pt-4 border-t border-rose-200/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-[#C2005A]" />
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                Categorías Creadas ({categoriasFiltradas.length})
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-8 py-2 bg-white rounded-xl border border-rose-100 focus:outline-none focus:border-[#C2005A] shadow-sm transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <p className="text-xs text-slate-400 italic">Cargando categorías...</p>
          ) : nuevasCategorias.length === 0 ? (
            <div className="p-6 bg-white/50 border border-dashed border-rose-200 rounded-2xl text-center">
              <p className="text-xs text-slate-500">
                No hay nuevas categorías personalizadas registradas.
              </p>
            </div>
          ) : categoriasFiltradas.length === 0 ? (
            <div className="p-6 bg-white/50 border border-dashed border-rose-200 rounded-2xl text-center">
              <p className="text-xs text-slate-500">
                No se encontraron categorías que coincidan con "<span className="font-semibold text-slate-700">{searchQuery}</span>".
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {categoriasFiltradas.map((cat) => (
                <CategoryCard
                  key={cat._id}
                  id={cat._id}
                  nombre={cat.nombre}
                  descripcion={cat.descripcion || "Sin descripción"}
                  icono={cat.icono || "layers"}
                  ruta={`/inventory/categoria/${cat._id}`}
                  canEditOrDelete={true} // Activado exclusivamente para las nuevas categorías
                  onCategoryUpdated={fetchCategorias}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <CreateCategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCategoryCreated={fetchCategorias}
      />
    </div>
  );
};
