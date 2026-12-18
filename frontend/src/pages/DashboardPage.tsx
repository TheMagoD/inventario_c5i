import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, QrCode, Boxes, UserPlus, ShieldAlert, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DashboardCard } from '../components/DashboardCard';


export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.rol === 'admin';

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-4 sm:p-6 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header Responsivo */}
        <header className="flex flex-col sm:flex-row gap-4 justify-between sm:items-center bg-white p-4 sm:p-5 rounded-2xl border border-rose-100 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-[#C2005A] to-[#8A003E] text-white rounded-xl shadow-sm shrink-0">
              <UserIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-slate-800 truncate">
                {user?.username}
              </p>
              <span className="inline-block text-[10px] bg-rose-100 text-[#C2005A] px-2 py-0.5 rounded-md uppercase font-extrabold tracking-wider mt-0.5">
                Rol: {user?.rol}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 active:scale-95 text-[#C2005A] px-4 py-2.5 sm:py-2 rounded-xl text-sm font-semibold border border-rose-200 transition-all cursor-pointer w-full sm:w-auto"
          >
            <LogOut className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </header>

        {/* Bienvenida y Mensaje de Contexto */}
        <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm">
          <h1 className="text-xl sm:text-2xl font-black text-[#C2005A]">
            ¡Hola, {user?.name || user?.username}!
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Bienvenido al Sistema de Inventarios C5i. Selecciona una opción para comenzar.
          </p>
        </div>

        {/* TARJETAS DE MÓDULOS PRINCIPALES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">

          {/* Módulo 1: Escanear */}
          <DashboardCard
            title="Escanear"
            description="Escanea código QR o código de barras para consultar rápidamente los datos de inventario."
            icon={QrCode}
            actionText="Abrir Escáner"
            onClick={() => navigate('/scan')}
          />

          {/* Módulo 2: Inventario */}
          <DashboardCard
            title="Inventario"
            description="Visualiza, agrega, edita dispositivos y organízalos por categorías en el sistema."
            icon={Boxes}
            actionText="Ver Inventario"
            onClick={() => navigate('/inventory')}
          />

          {/* Módulo 3: Salidas (Fuera de DashboardCard pero con su diseño disabled exacto) */}
          <DashboardCard
            title="Salidas"
            description="Registra y controla las salidas de dispositivos o material del almacén."
            icon={ArrowUpRight}
            actionText="Registrar Salida"
            onClick={() => navigate('/outputs')}
          />


          {/* Módulo 4: Usuarios */}
          {isAdmin ? (
            <DashboardCard
              title="Usuarios"
              description="Módulo de administración para dar de alta y gestionar nuevos usuarios."
              icon={UserPlus}
              actionText="Gestionar Usuarios"
              onClick={() => navigate('/users')}
            />
          ) : (
            <DashboardCard
              title="Usuarios"
              description="Acceso restringido. Opción reservada únicamente para cuentas Administradoras."
              icon={ShieldAlert}
              actionText="Solo Administradores"
              disabled
            />
          )}

        </div>

      </div>
    </div>
  );
};