import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { lazy, Suspense } from "react";

// OPTIMIZADO: Lazy loading para páginas no críticas
import Landing from "@/pages/landing";
import Chat from "@/pages/chat"; // Mantener directo porque es la página principal
import AccessPage from "@/pages/access"; // Mantener directo porque es entrada

// Lazy loading para páginas secundarias
const Login = lazy(() => import("@/pages/login"));
const Register = lazy(() => import("@/pages/register"));
const Collections = lazy(() => import("@/pages/collections"));
const Profile = lazy(() => import("@/pages/profile"));
const ShoppingList = lazy(() => import("@/pages/shopping-list"));
const NotFound = lazy(() => import("@/pages/not-found"));

// Componente de carga simple
function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
        <span className="text-muted-foreground">Cargando...</span>
      </div>
    </div>
  );
}

function Router() {
  const { isAuthenticated, isLoading, isGuest } = useAuth();

  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Switch>
        {/* Auth pages - always available first */}
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/access" component={AccessPage} />
        
        {/* Main app routes */}
        {isLoading ? (
          <Route path="/" component={Landing} />
        ) : isAuthenticated ? (
          <>
            <Route path="/" component={Chat} />
            <Route path="/collections" component={Collections} />
            <Route path="/profile" component={Profile} />
            <Route path="/shopping-list" component={ShoppingList} />
          </>
        ) : isGuest ? (
          <>
            <Route path="/" component={Chat} />
            <Route path="/collections" component={Landing} />
            <Route path="/profile" component={Landing} />
            <Route path="/shopping-list" component={Landing} />
          </>
        ) : (
          <Route path="/" component={Landing} />
        )}
        
        {/* Catch all - must be last */}
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
