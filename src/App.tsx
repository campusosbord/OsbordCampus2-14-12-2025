import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SupabaseLMSProvider } from "@/contexts/SupabaseLMSContext";
import { LMSProvider } from "@/providers/LMSProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminRoute } from "@/components/AdminRoute";
import { AuthProvider } from "@/contexts/AuthContext";
import { AssignmentExpiryMonitor } from "@/components/AssignmentExpiryMonitor";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Courses from "./pages/Courses";
import CreateCourse from "./pages/CreateCourse";
import EditCourse from "./pages/EditCourse";
import CourseDetails from "./pages/CourseDetails";
import CourseViewer from "./pages/CourseViewer";
import Users from "./pages/Users";
import Assignments from "./pages/Assignments";
import CourseCompletions from "./pages/CourseCompletions";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Backup from "./pages/Backup";
import Maintenance from "./pages/Maintenance";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <SupabaseLMSProvider>
        <LMSProvider>
          <TooltipProvider>
            <Toaster />
            <AssignmentExpiryMonitor />
            <BrowserRouter>
              <Routes>
                {/* Public routes */}
                <Route
                  path="/auth"
                  element={
                    <ProtectedRoute requireAuth={false} redirectTo="/">
                      <Auth />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/maintenance"
                  element={<Maintenance />}
                />
                
                {/* Protected routes */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Index />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/courses"
                  element={
                    <ProtectedRoute>
                      <Courses />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/courses/create"
                  element={
                    <ProtectedRoute>
                      <CreateCourse />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/courses/:id/edit"
                  element={
                    <ProtectedRoute>
                      <EditCourse />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/courses/:id"
                  element={
                    <ProtectedRoute>
                      <CourseDetails />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/courses/:id/view"
                  element={
                    <ProtectedRoute>
                      <CourseViewer />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <AdminRoute>
                      <Users />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/assignments"
                  element={
                    <AdminRoute>
                      <Assignments />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/course-completions"
                  element={
                    <ProtectedRoute>
                      <CourseCompletions />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notifications />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/backup"
                  element={
                    <AdminRoute>
                      <Backup />
                    </AdminRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </LMSProvider>
      </SupabaseLMSProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;