import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import type { User } from '../types/auth';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  /** true cuando la sesión se cerró automáticamente por token vencido/inválido */
  sessionExpired: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 1. Ajuste de URL: Garantiza que la ruta siempre incluya /api correctamente
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const SESSION_EXPIRED_KEY = 'sessionExpired';
// Margen de seguridad para no usar un token que está a punto de vencer
const EXPIRATION_MARGIN_MS = 5_000;
// setTimeout no acepta valores mayores a 2^31-1 ms (~24.8 días)
const MAX_TIMEOUT_MS = 2_147_483_647;

/** Devuelve la fecha de vencimiento del JWT en ms (o null si no se puede leer). */
const getTokenExpiration = (token: string): number | null => {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(token);
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
};

/** Un token sin fecha legible se considera inválido para no dejar sesiones "muertas". */
const isTokenExpired = (token: string): boolean => {
  const exp = getTokenExpiration(token);
  if (exp === null) return true;
  return exp - EXPIRATION_MARGIN_MS <= Date.now();
};

const clearStoredSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);
  // 2. Evita re-direccionamientos en falso mientras leemos localStorage
  const [loading, setLoading] = useState<boolean>(true);

  // Cierra la sesión y marca que fue por vencimiento (para avisar en el login)
  const expireSession = useCallback(() => {
    clearStoredSession();
    sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
    setToken(null);
    setUser(null);
    setSessionExpired(true);
  }, []);

  // Referencia estable para usarla desde los interceptores globales
  const expireSessionRef = useRef(expireSession);
  expireSessionRef.current = expireSession;

  // 3. Restaura la sesión al recargar, PERO descarta el token si ya venció
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1') {
        setSessionExpired(true);
      }

      if (savedToken && savedUser) {
        if (isTokenExpired(savedToken)) {
          // Token vencido: no lo restauramos para que el usuario vea el login
          // con un aviso en lugar de una pantalla sin datos.
          clearStoredSession();
          sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
          setSessionExpired(true);
        } else {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      }
    } catch (error) {
      console.error("Error leyendo datos del localStorage:", error);
      clearStoredSession();
    } finally {
      setLoading(false);
    }
  }, []);

  // 4. Cierra la sesión automáticamente en el momento exacto en que vence el token,
  //    aunque la pestaña se quede abierta. También re-verifica al volver a la pestaña
  //    (por si la computadora estuvo suspendida y el timer no corrió).
  useEffect(() => {
    if (!token) return;

    const exp = getTokenExpiration(token);
    if (exp === null) {
      expireSession();
      return;
    }

    const remaining = exp - EXPIRATION_MARGIN_MS - Date.now();
    if (remaining <= 0) {
      expireSession();
      return;
    }

    const timer = window.setTimeout(expireSession, Math.min(remaining, MAX_TIMEOUT_MS));

    const recheck = () => {
      if (document.visibilityState === 'visible' && isTokenExpired(token)) {
        expireSession();
      }
    };
    document.addEventListener('visibilitychange', recheck);
    window.addEventListener('focus', recheck);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', recheck);
      window.removeEventListener('focus', recheck);
    };
  }, [token, expireSession]);

  // 5. Red de seguridad global: si el backend responde 401 en cualquier petición
  //    (fetch o axios) significa que el token ya no sirve -> cerrar sesión.
  useEffect(() => {
    const isApiRequest = (url: string) => url.startsWith(API_URL);
    const isLoginRequest = (url: string) => url.includes('/auth/login');

    const handleUnauthorized = (url: string) => {
      if (isApiRequest(url) && !isLoginRequest(url)) {
        expireSessionRef.current();
      }
    };

    // --- fetch ---
    const originalFetch = window.fetch;
    window.fetch = async (input, init) => {
      const response = await originalFetch(input, init);
      if (response.status === 401) {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        handleUnauthorized(url);
      }
      return response;
    };

    // --- axios ---
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          handleUnauthorized(error.config?.url ?? '');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      window.fetch = originalFetch;
      axios.interceptors.response.eject(interceptorId);
    };
  }, []);

  // Login Real consumiendo la API del Backend
  const login = async (username: string, password: string) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.mensaje || 'Error al iniciar sesión');
    }

    // Si las credenciales son válidas, guardamos el token y datos de usuario
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    setSessionExpired(false);
    setToken(data.token);
    setUser(data.usuario);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.usuario));
  };

  const logout = () => {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    setSessionExpired(false);
    setToken(null);
    setUser(null);
    clearStoredSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        sessionExpired,
        login,
        logout,
      }}
    >
      {/* 6. Bloqueamos el render de los hijos hasta que loading sea false */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          Cargando sesión...
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};
