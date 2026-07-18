import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { InventoryProvider } from './context/InventoryContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import GuestRoute from './components/auth/GuestRoute';
import LoggedInPanelGuard from './components/auth/LoggedInPanelGuard';
import InventoryLayout from './components/inventory/InventoryLayout';
import Home from './pages/Home';
import About from './pages/About';
import Services from './pages/Services';
import FAQ from './pages/FAQ';
import Login from './pages/Login';
import InventoryModify from './pages/inventory/InventoryModify';
import InventorySuspended from './pages/inventory/InventorySuspended';
import InventoryCategory from './pages/inventory/InventoryCategory';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <LoggedInPanelGuard />
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="nosotros" element={<About />} />
            <Route path="servicios" element={<Services />} />
            <Route path="faq" element={<FAQ />} />

            <Route
              path="login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />

            <Route
              path="usuario"
              element={
                <ProtectedRoute>
                  <Navigate to="/inventario/todo" replace />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Route>

          <Route
            path="/inventario"
            element={
              <ProtectedRoute fallback="notfound">
                <InventoryProvider>
                  <InventoryLayout />
                </InventoryProvider>
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="todo" replace />} />
            <Route path="modificar" element={<InventoryModify />} />
            <Route path="suspendidos" element={<InventorySuspended />} />
            <Route path=":categoryId" element={<InventoryCategory />} />
          </Route>
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
