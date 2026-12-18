import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import logoC5i from "../assets/logoc5i.png";

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { login, sessionExpired } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Por favor completa todos los campos.");
      return;
    }

    try {
      setIsLoading(true);
      await login(username, password);
      navigate("/dashboard");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Ocurrió un error inesperado al conectar con el servidor.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#C2005A] via-[#8A003E] to-[#C2005A] md:bg-none md:bg-rose-50/60 flex items-center justify-center p-4">
      <div className="w-full max-w-md md:max-w-4xl bg-white rounded-3xl shadow-2xl border border-rose-100 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        
        {/* PANEL IZQUIERDO */}
        <div className="relative bg-white pt-6 pb-2 px-6 md:p-12 flex flex-col justify-between items-center text-center text-[#C2005A]">
          <div className="md:my-auto flex flex-col items-center w-full">
            <img
              src={logoC5i}
              alt="Logo C5i"
              className="h-36 sm:h-44 md:h-52 w-auto object-contain mx-auto transition-all"
            />
            <h1 className="hidden md:block text-4xl md:text-5xl font-black tracking-tight leading-tight uppercase text-[#C2005A] mt-6">
              BIENVENIDO
            </h1>
          </div>
          <div className="hidden md:block text-xs text-[#C2005A]/40 font-mono select-none">
            /// Sistema de inventario ///
          </div>
        </div>

        {/* PANEL DERECHO */}
        <div className="relative pt-2 pb-6 px-6 sm:p-10 md:p-12 flex flex-col justify-center bg-white md:bg-gradient-to-br md:from-[#C2005A] md:to-[#8A003E] text-slate-800 md:text-white">
          <div className="hidden md:block absolute top-0 right-0 w-20 h-20 overflow-hidden pointer-events-none">
            <div className="w-16 h-16 bg-white/10 rounded-full absolute -top-4 -right-4 flex items-end justify-start p-3">
              <div className="w-10 h-10 border border-white/20 rounded-full" />
            </div>
          </div>

          <div className="max-w-sm mx-auto w-full">
            <h2 className="text-4xl sm:text-4xl md:text-3xl font-bold text-[#C2005A] md:text-white text-center mb-4 sm:mb-8">
              Login
            </h2>

            {sessionExpired && !error && (
              <div className="mb-4 p-3 bg-amber-500/10 md:bg-white/15 text-amber-700 md:text-white border border-amber-200 md:border-white/30 text-xs rounded-lg text-center font-medium backdrop-blur-sm">
                Tu sesión expiró por seguridad. Vuelve a iniciar sesión para continuar.
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 md:bg-red-500/20 text-red-600 md:text-white border border-red-200 md:border-red-300/40 text-xs rounded-lg text-center font-medium backdrop-blur-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 md:text-rose-100 mb-1.5 ml-1">
                  Usuario
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nombre de usuario"
                  disabled={isLoading}
                  className="w-full px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 md:bg-white text-slate-800 border border-slate-200 md:border-rose-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] md:focus:ring-white transition-all text-sm shadow-inner disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 md:text-rose-100 mb-1.5 ml-1">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={isLoading}
                    className="w-full px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 md:bg-white text-slate-800 border border-slate-200 md:border-rose-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] md:focus:ring-white transition-all text-sm pr-10 shadow-inner disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#C2005A] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-[#C2005A] to-[#8A003E] md:bg-none md:bg-white hover:bg-rose-50 text-white md:text-[#C2005A] font-extrabold py-3 rounded-2xl shadow-lg shadow-black/10 md:shadow-black/20 transition-all duration-300 text-sm hover:scale-[1.03] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Iniciando Sesión...
                    </>
                  ) : (
                    "Ingresar"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};