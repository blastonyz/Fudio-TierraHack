import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import AccessPage from "@/pages/access";
import Chat from "@/pages/chat";
import Collections from "@/pages/collections";
import Profile from "@/pages/profile";
import ShoppingList from "@/pages/shopping-list";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading, isGuest } = useAuth();

  return (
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
