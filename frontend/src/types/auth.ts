export type Role = 'admin' | 'usuario';

export interface User {
  id: string;
  username: string;
  name: string;
  rol: Role; // Cambiado de "role" a "rol"
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}