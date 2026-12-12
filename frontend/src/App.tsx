import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Barcode } from './components/Barcode';
import { RequireAdmin, RequireAuth } from './components/Protected';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import MyBookings from './pages/MyBookings';
import AdminEvents from './pages/AdminEvents';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <RequireAuth>
                    <MyBookings />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminEvents />
                  </RequireAdmin>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>

          {/* Ticket-back footer: fine print, hairlines and a barcode. */}
          <footer className="border-t-[1.5px] border-ink/15 bg-paper-raised">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <p className="eyebrow text-ink-soft">
                TicketWave · Event ticket booking · Incubyte TDD kata
              </p>
              <Barcode seed="TICKETWAVE-INCUBYTE" className="h-5 max-w-52 text-ink/40" />
            </div>
          </footer>

          <div className="grain" aria-hidden="true" />
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
