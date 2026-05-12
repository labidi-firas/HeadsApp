import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "next-themes";

// Pages
import LandingPage from "./pages/LandingPage";
import EventRegister from "./pages/EventRegister";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import OAuthSuccess from "./pages/OAuthSuccess";
import CompleteProfile from "./pages/CompleteProfile";
import AuthCallback from "./pages/AuthCallback";

// Laboratory Pages
import LaboratoryDashboard from "./pages/laboratory/Dashboard";
import Events from "./pages/laboratory/Events";
import Sponsorships from "./pages/laboratory/Sponsorships";
import SponsorshipRequests from "./pages/laboratory/SponsorshipRequests";
import Declare from "./pages/laboratory/Declare";
import Import from "./pages/laboratory/Import";
import LaboratoryProfile from "./pages/laboratory/Profile";
import Team from "./pages/laboratory/Team";

// Participant Pages
import ParticipantEvents from "./pages/participant/Events";
import ParticipantRegistrations from "./pages/participant/Registrations";
import ParticipantProfile from "./pages/participant/Profile";
// import ParticipantRegister from "./pages/participant/Register";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminEvents from "./pages/admin/Events";
import AdminParticipants from "./pages/admin/Participants";
import AdminConflicts from "./pages/admin/Conflicts";
import Users from "./pages/admin/Users";
import AIConfig from "./pages/admin/AIConfig";
import AdminCheckIn from "./pages/admin/CheckIn";
import AdminOfficialAttendees from "./pages/admin/OfficialAttendees";
import AdminCertificates from "./pages/admin/Certificates";

// Participant extras
import ParticipantCertificates from "./pages/participant/Certificates";

// Public
import VerifyCertificate from "./pages/VerifyCertificate";

const queryClient = new QueryClient();

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { isAuthenticated, user, isLoading } = useAuth();

  // Show nothing while checking authentication
  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    const roleRoutes: Record<string, string> = {
      LABORATORY: '/dashboard',
      PARTICIPANT: '/participant/events',
      ADMIN: '/admin/dashboard',
    };
    return <Navigate to={roleRoutes[user.role] || '/'} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated, user } = useAuth();

  const homePath = user?.role === 'PARTICIPANT' ? '/participant/events'
    : user?.role === 'ADMIN' ? '/admin/dashboard'
    : '/dashboard';

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/events" element={<LandingPage />} />
      <Route path="/event/register/:eventId" element={<EventRegister />} />
      <Route 
        path="/login" 
        element={isAuthenticated ? <Navigate to={homePath} replace /> : <Login />} 
      />
      <Route 
        path="/register" 
        element={<Register />}
      />
      <Route 
        path="/verify-email" 
        element={<VerifyEmail />}
      />
      <Route 
        path="/forgot-password" 
        element={isAuthenticated ? <Navigate to={homePath} replace /> : <ForgotPassword />} 
      />
      <Route 
        path="/reset-password/:token" 
        element={isAuthenticated ? <Navigate to={homePath} replace /> : <ResetPassword />} 
      />
      <Route path="/oauth/success" element={<OAuthSuccess />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/complete-profile" element={<CompleteProfile />} />

      {/* Laboratory routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <LaboratoryDashboard />
        </ProtectedRoute>
      } />
      <Route path="/laboratory/events" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <Events />
        </ProtectedRoute>
      } />
      <Route path="/sponsorships" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <Sponsorships />
        </ProtectedRoute>
      } />
      <Route path="/sponsorship-requests" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <SponsorshipRequests />
        </ProtectedRoute>
      } />
      <Route path="/declare" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <Declare />
        </ProtectedRoute>
      } />
      <Route path="/import" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <Import />
        </ProtectedRoute>
      } />
      <Route path="/laboratory/profile" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <LaboratoryProfile />
        </ProtectedRoute>
      } />
      <Route path="/laboratory/team" element={
        <ProtectedRoute allowedRoles={['LABORATORY']}>
          <Team />
        </ProtectedRoute>
      } />

      {/* Participant routes */}
      <Route path="/participant/events" element={
        <ProtectedRoute allowedRoles={['PARTICIPANT']}>
          <ParticipantEvents />
        </ProtectedRoute>
      } />
      <Route path="/participant/registrations" element={
        <ProtectedRoute allowedRoles={['PARTICIPANT']}>
          <ParticipantRegistrations />
        </ProtectedRoute>
      } />
      <Route path="/participant/profile" element={
        <ProtectedRoute allowedRoles={['PARTICIPANT']}>
          <ParticipantProfile />
        </ProtectedRoute>
      } />
      {/* Temporarily disabled - participant event registration */}
      {/* <Route path="/participant/register/:eventId" element={
        <ProtectedRoute allowedRoles={['participant']}>
          <ParticipantRegister />
        </ProtectedRoute>
      } /> */}

      {/* Admin routes */}
      <Route path="/admin/dashboard" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/events" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminEvents />
        </ProtectedRoute>
      } />
      <Route path="/admin/participants" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminParticipants />
        </ProtectedRoute>
      } />
      <Route path="/admin/conflicts" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminConflicts />
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <Users />
        </ProtectedRoute>
      } />
      <Route path="/admin/ai-config" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AIConfig />
        </ProtectedRoute>
      } />
      <Route path="/admin/check-in" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminCheckIn />
        </ProtectedRoute>
      } />
      <Route path="/admin/official-attendees" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminOfficialAttendees />
        </ProtectedRoute>
      } />
      <Route path="/admin/certificates" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminCertificates />
        </ProtectedRoute>
      } />

      {/* Participant certificate route */}
      <Route path="/participant/certificates" element={
        <ProtectedRoute allowedRoles={['PARTICIPANT']}>
          <ParticipantCertificates />
        </ProtectedRoute>
      } />

      {/* Public certificate verification */}
      <Route path="/verify/certificate/:token" element={<VerifyCertificate />} />

      {/* Catch-all */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
