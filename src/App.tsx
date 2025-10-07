import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppProvider } from "@/contexts/AppContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { MainLayout } from "@/components/Layout/MainLayout";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AppProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <Routes>
              <Route path="/" element={<MainLayout />} />
              <Route path="/dashboard" element={<MainLayout />} />
              <Route path="/accounts" element={<MainLayout />} />
              <Route path="/loans" element={<MainLayout />} />
              <Route path="/transactions" element={<MainLayout />} />
              <Route path="/reports" element={<MainLayout />} />
              <Route path="/settings" element={<MainLayout />} />
              <Route path="/members" element={<MainLayout />} />
              <Route path="/expenses" element={<MainLayout />} />
              <Route path="/dues" element={<MainLayout />} />
              <Route path="/invoicing" element={<MainLayout />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AppProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
