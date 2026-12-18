import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  UserPlus,
  Users,
  Shield,
  User as UserIcon,
  Loader2,
  CheckCircle,
  AlertCircle,
  Edit2,
  Trash2,
  X,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import type { Role } from '../types/auth';
import {
  EditUserModal,
  type UsuarioItem
} from '../components/users/EditUserModal';
import { DeleteUserModal } from '../components/users/DeleteUserModal';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const UsersPage: React.FC = () => {
  const navigate = useNavigate();
  const { token, user: currentUser } = useAuth();

  // Registro de usuarios
  const [nombre, setNombre] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<Role>('usuario');

  // Estados generales
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filtros y Paginación
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRolFilter, setSelectedRolFilter] = useState('TODOS');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const ITEMS_PER_PAGE = 8;

  // Modales
  const [userToEdit, setUserToEdit] =
    useState<UsuarioItem | null>(null);

  const [userToDelete, setUserToDelete] =
    useState<UsuarioItem | null>(null);

  const fetchUsuarios = async () => {
    try {
      setFetching(true);

      const res = await fetch(`${API_URL}/usuarios`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();

      if (res.ok) {
        setUsuarios(data);
      }
    } catch {
      console.error('Error al obtener la lista de usuarios');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchUsuarios();
  }, [token]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedRolFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!nombre || !username || !password) {
      setError(
        'Por favor completa todos los campos requeridos.'
      );
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nombre,
          user_name: username,
          password,
          rol
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.mensaje || 'Error al registrar el usuario'
        );
      }

      setSuccess('¡Usuario registrado correctamente!');

      setNombre('');
      setUsername('');
      setPassword('');
      setRol('usuario');

      fetchUsuarios();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error inesperado');
      }
    } finally {
      setLoading(false);
    }
  };

  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((u) => {
      const matchSearch =
        u.user_name
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        u.nombre
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchRol =
        selectedRolFilter === 'TODOS' ||
        u.rol === selectedRolFilter;

      return matchSearch && matchRol;
    });
  }, [usuarios, searchTerm, selectedRolFilter]);

  const totalPages =
    Math.ceil(
      usuariosFiltrados.length / ITEMS_PER_PAGE
    ) || 1;

  const usuariosPaginados = useMemo(() => {
    const start =
      (currentPage - 1) * ITEMS_PER_PAGE;

    return usuariosFiltrados.slice(
      start,
      start + ITEMS_PER_PAGE
    );
  }, [usuariosFiltrados, currentPage]);

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-4 sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <header className="flex items-center justify-between bg-white p-4 sm:p-5 rounded-2xl border border-rose-100 shadow-md">
          <div className="flex items-center gap-3">

            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 bg-rose-50 hover:bg-rose-100 text-[#C2005A] rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-[#C2005A]" />
                Gestión de Usuarios
              </h1>

              <p className="text-xs text-slate-500">
                Módulo exclusivo para Administradores
              </p>
            </div>
          </div>

          <button
            onClick={fetchUsuarios}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors cursor-pointer"
            title="Recargar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </header>

        {/* Alertas */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-200 text-red-600 rounded-2xl text-xs flex items-center justify-between">

            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>

            <button
              onClick={() => setError('')}
              className="cursor-pointer font-bold"
            >
              <X className="w-4 h-4" />
            </button>

          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-200 text-emerald-600 rounded-2xl text-xs flex items-center justify-between">

            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              {success}
            </div>

            <button
              onClick={() => setSuccess('')}
              className="cursor-pointer font-bold"
            >
              <X className="w-4 h-4" />
            </button>

          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Formulario */}
          <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm h-fit space-y-4">

            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#C2005A]" />
              Nuevo Usuario
            </h2>

            <form
              onSubmit={handleSubmit}
              className="space-y-3 text-xs"
            >

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nombre Completo *
                </label>

                <input
                  type="text"
                  value={nombre}
                  onChange={(e) =>
                    setNombre(e.target.value)
                  }
                  placeholder="Ej. Juan Pérez"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nombre de Usuario *
                </label>

                <input
                  type="text"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                  placeholder="Ej. jperez"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Contraseña *
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Rol de Usuario *
                </label>

                <select
                  value={rol}
                  onChange={(e) =>
                    setRol(e.target.value as Role)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                  required
                >
                  <option value="usuario">
                    Usuario General
                  </option>

                  <option value="admin">
                    Administrador
                  </option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Registrar Usuario'
                )}
              </button>

            </form>
          </div>

          {/* Sección de Tabla y Filtros */}
          <div className="lg:col-span-2 space-y-4">

            {/* Barra de Búsqueda y Filtros */}
            <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm space-y-3">

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) =>
                    setSearchTerm(e.target.value)
                  }
                  placeholder="Buscar por usuario o nombre completo..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">

                <div className="flex items-center gap-1 text-slate-500 font-semibold mr-1">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filtros:</span>
                </div>

                <select
                  value={selectedRolFilter}
                  onChange={(e) =>
                    setSelectedRolFilter(e.target.value)
                  }
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="TODOS">
                    Todos los Roles
                  </option>

                  <option value="admin">
                    Administrador
                  </option>

                  <option value="usuario">
                    Usuario General
                  </option>
                </select>

              </div>
            </div>

            {/* Tabla de Usuarios */}
            <div className="bg-white rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex flex-col justify-between">

              {/* CONTENEDOR CON SCROLL HORIZONTAL */}
              <div className="overflow-x-auto w-full">

                {/* min-w evita que las columnas se aplasten en celular */}
                <table className="min-w-[650px] w-full text-left text-xs">

                  <thead className="bg-rose-50/50 text-slate-600 font-bold border-b border-rose-100">
                    <tr>

                      <th className="px-4 py-3 min-w-[180px]">
                        Usuario
                      </th>

                      <th className="px-4 py-3 min-w-[220px]">
                        Nombre
                      </th>

                      <th className="px-4 py-3 min-w-[140px]">
                        Rol
                      </th>

                      <th className="px-4 py-3 min-w-[120px] text-right">
                        Acciones
                      </th>

                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {fetching ? (

                      <tr>
                        <td
                          colSpan={4}
                          className="text-center py-8 text-slate-400"
                        >
                          Cargando lista de usuarios...
                        </td>
                      </tr>

                    ) : usuariosPaginados.length === 0 ? (

                      <tr>
                        <td
                          colSpan={4}
                          className="text-center py-8 text-slate-400"
                        >
                          No se encontraron usuarios con los criterios de búsqueda.
                        </td>
                      </tr>

                    ) : (

                      usuariosPaginados.map((u) => (

                        <tr
                          key={u._id}
                          className="hover:bg-rose-50/20 transition-colors"
                        >

                          {/* Usuario */}
                          <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">

                            <div
                              className="flex items-center gap-2"
                              title={u.user_name}
                            >

                              <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                              <span>
                                {u.user_name}
                              </span>

                            </div>

                          </td>

                          {/* Nombre */}
                          <td
                            className="px-4 py-3 whitespace-nowrap text-slate-600"
                            title={u.nombre}
                          >
                            {u.nombre}
                          </td>

                          {/* Rol */}
                          <td className="px-4 py-3 whitespace-nowrap">

                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                                u.rol === 'admin'
                                  ? 'bg-rose-100 text-[#C2005A]'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >

                              {u.rol === 'admin' && (
                                <Shield className="w-2.5 h-2.5" />
                              )}

                              {u.rol}

                            </span>

                          </td>

                          {/* Acciones */}
                          <td className="px-4 py-3 whitespace-nowrap">

                            <div className="flex items-center justify-end gap-2">

                              {/* Editar */}
                              <button
                                onClick={() =>
                                  setUserToEdit(u)
                                }
                                className="p-2 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer"
                                title="Editar usuario"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              {/* Eliminar */}
                              {currentUser?.id !== u._id && (
                                <button
                                  onClick={() =>
                                    setUserToDelete(u)
                                  }
                                  className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer"
                                  title="Eliminar usuario"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}

                            </div>

                          </td>

                        </tr>

                      ))
                    )}

                  </tbody>

                </table>

              </div>

              {/* Paginación */}
              {!fetching &&
                usuariosFiltrados.length > 0 && (

                  <div className="px-4 py-3 border-t border-rose-100 bg-rose-50/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">

                    <div className="text-center sm:text-left">
                      Mostrando{' '}
                      <span className="font-semibold">
                        {(currentPage - 1) *
                          ITEMS_PER_PAGE +
                          1}
                      </span>{' '}
                      a{' '}
                      <span className="font-semibold">
                        {Math.min(
                          currentPage *
                            ITEMS_PER_PAGE,
                          usuariosFiltrados.length
                        )}
                      </span>{' '}
                      de{' '}
                      <span className="font-semibold">
                        {usuariosFiltrados.length}
                      </span>{' '}
                      resultados
                    </div>

                    <div className="flex items-center gap-1">

                      <button
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.max(prev - 1, 1)
                          )
                        }
                        disabled={currentPage === 1}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <span className="px-3 font-medium text-slate-700">
                        Página {currentPage} de{' '}
                        {totalPages}
                      </span>

                      <button
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(
                              prev + 1,
                              totalPages
                            )
                          )
                        }
                        disabled={
                          currentPage === totalPages
                        }
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                    </div>

                  </div>

                )}

            </div>
          </div>
        </div>
      </div>

      {/* Modal Editar Usuario */}
      {userToEdit && (
        <EditUserModal
          user={userToEdit}
          token={token}
          onClose={() => setUserToEdit(null)}
          onSuccess={(msg) => {
            setSuccess(msg);
            fetchUsuarios();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {/* Modal Eliminar Usuario */}
      {userToDelete && (
        <DeleteUserModal
          user={userToDelete}
          token={token}
          onClose={() => setUserToDelete(null)}
          onSuccess={(msg) => {
            setSuccess(msg);
            fetchUsuarios();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

    </div>
  );
};