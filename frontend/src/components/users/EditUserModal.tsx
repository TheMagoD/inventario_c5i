import React, { useState } from "react";
import { Edit2, X, KeyRound, Loader2 } from "lucide-react";
import type { Role } from "../../types/auth";
import { useAuth } from "../../context/AuthContext"; // Importamos el contexto de Auth

export interface UsuarioItem {
  _id: string;
  nombre: string;
  user_name: string;
  rol: Role;
}
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface EditUserModalProps {
  user: UsuarioItem;
  token: string | null;
  onClose: () => void;
  onSuccess: (mensaje: string) => void;
  onError: (mensaje: string) => void;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  user,
  token,
  onClose,
  onSuccess,
  onError,
}) => {
  const { user: currentUser, logout } = useAuth(); // Obtenemos el usuario actual y la función logout

  const [nombre, setNombre] = useState(user.nombre);
  const [username, setUsername] = useState(user.user_name);
  const [rol, setRol] = useState<Role>(user.rol);
  const [password, setPassword] = useState("");
  const [changePassword, setChangePassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const bodyPayload: Record<string, string> = {
        nombre,
        user_name: username,
        rol,
      };

      if (changePassword && password) {
        bodyPayload.password = password;
      }

      const res = await fetch(
        `${API_URL}/usuarios/${user._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(bodyPayload),
        },
      );

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.mensaje || "Error al actualizar usuario");

      // Validación de seguridad por ID
      const isSelfUpdate = String(currentUser?.id) === String(user._id);
      const lostAdminPrivileges = user.rol === "admin" && rol !== "admin";

      if (isSelfUpdate && lostAdminPrivileges) {
        onClose();
        logout();
        return;
      }

      onSuccess(`Usuario "${username}" actualizado con éxito.`);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) onError(err.message);
      else onError("Error al actualizar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-rose-100 space-y-5 animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center border-b border-rose-100 pb-3">
          <h3 className="text-lg font-bold text-[#C2005A] flex items-center gap-2">
            <Edit2 className="w-5 h-5" />
            Actualizar Usuario
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Nombre Completo
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Nombre de Usuario
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Rol
            </label>
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value as Role)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
            >
              <option value="usuario">Usuario General</option>
              <option value="admin">Administrador</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setChangePassword(!changePassword)}
              className="text-xs text-[#C2005A] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {changePassword
                ? "Cancelar cambio de contraseña"
                : "¿Establecer nueva contraseña?"}
            </button>

            {changePassword && (
              <div className="mt-2">
                <input
                  type="password"
                  placeholder="Escribe la nueva contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  required={changePassword}
                />
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-1/2 bg-gradient-to-r from-[#C2005A] to-[#8A003E] text-white font-bold py-2.5 rounded-xl shadow-md cursor-pointer flex justify-center items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Guardar Cambios"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
