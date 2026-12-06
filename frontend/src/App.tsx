import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TelemetryProvider } from './context/TelemetryContext';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { AlertToaster } from './components/AlertToaster';
import { MobileSosOverlay } from './components/MobileSosOverlay';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { CircuitLabPage } from './pages/CircuitLabPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyControlRoomPage } from './pages/EmergencyControlRoomPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DeviceConfigPage } from './pages/DeviceConfigPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TelemetryProvider>
          <div className="min-h-screen flex flex-col bg-[#040812] text-slate-100 overflow-x-hidden">
            <Navbar />
            <main className="flex-1 pb-20 lg:pb-0">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/circuit-lab" element={<CircuitLabPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/emergency-room"
                  element={
                    <ProtectedRoute>
                      <EmergencyControlRoomPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/monitoring"
                  element={
                    <ProtectedRoute>
                      <LiveMonitoringPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <ProtectedRoute>
                      <AnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/devices"
                  element={
                    <ProtectedRoute>
                      <DeviceConfigPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <footer className="border-t border-slate-800/80 py-5 px-4 mb-16 lg:mb-0 text-center text-xs text-slate-500">
              SmartSniffer 2.0 Emergency Response System • NodeMCU ESP8266 + MQ-6 + I2C LCD + 5V Buzzer + SIM800L GSM
            </footer>
            <MobileBottomNav />
            <AlertToaster />
            <MobileSosOverlay />
          </div>
        </TelemetryProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
