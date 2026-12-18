import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { UsersPage } from './pages/UsersPage';
import { InventoryPage } from './pages/InventoryPage';
import { CamarasPage } from './pages/CamarasPage';
import { ComponentesPcPage } from './pages/ComponentesPcPage';
import { EnlacesPage } from './pages/EnlacesPage';
import { LicenciasPage } from './pages/LicenciaPage';
import { UnidadesAlmacenamientoPage } from './pages/UnidadesAlmacenamientoPage';
import { SwitchesPage } from './pages/SwitchesPage';
import { ServidoresPage } from './pages/ServidoresPage';
import { CategoriaDinamicaPage } from './pages/CategoriaDinamicaPage';
import { ScanPage } from './pages/ScanPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PostesPage } from './pages/PostesPage';
import { CpuPage } from './pages/CpuPage';
import { OutputsPage } from './pages/Salidas/OutputsPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Ruta Pública */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rutas Protegidas (Requieren estar logueado) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            
            {/* Ruta del Módulo de Escáner */}
            <Route path="/scan" element={<ScanPage />} />
            <Route path="/outputs" element={<OutputsPage />} />
            
            {/* Rutas de Inventario (Accesibles por admin y usuario) */}
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/inventory/camaras" element={<CamarasPage />} />
            <Route path="/inventory/componentes-pc" element={<ComponentesPcPage />} />
            <Route path="/inventory/enlaces" element={<EnlacesPage />} />
            <Route path="/inventory/licencias" element={<LicenciasPage />} />
            <Route path="/inventory/unidades-almacenamiento" element={<UnidadesAlmacenamientoPage />} />
            <Route path="/inventory/switches" element={<SwitchesPage />} />
            <Route path="/inventory/servidores" element={<ServidoresPage />} />
            <Route path="/inventory/cpu" element={<CpuPage />} />
            <Route path="/inventory/postes" element={<PostesPage />} />
            
            {/* Ruta Dinámica para Nuevas Categorías */}
            <Route path="/inventory/categoria/:id" element={<CategoriaDinamicaPage />} />

            {/* Ruta Exclusiva para Administradores */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
          </Route>

          {/* Redirección por defecto */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
