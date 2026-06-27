import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";

import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import LoadingVerification from "@/pages/LoadingVerification";
import Dashboard from "@/pages/Dashboard";
import Playground from "@/pages/Playground";
import ApiKeys from "@/pages/ApiKeys";
import ModelsPage from "@/pages/Models";
import ModelDetail from "@/pages/ModelDetail";
import ProvidersPage from "@/pages/Providers";
import UsageLogs from "@/pages/UsageLogs";
import Leaderboards from "@/pages/Leaderboards";
import Pricing from "@/pages/Pricing";
import Account from "@/pages/Account";
import Docs from "@/pages/Docs";
import Privacy from "@/pages/Privacy";
import Terms from "@/pages/Terms";
import { WorkspaceProvider } from "@/contexts/workspace-context";

function AppLayoutRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function ProtectedAppLayoutRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <AppLayout>
      <ProtectedRoute component={Component} />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      {/* Public routes - AppLayout handles landing vs auth page layout */}
      <Route path="/">
        {() => <AppLayoutRoute component={Landing} />}
      </Route>
      <Route path="/auth">
        {() => <AppLayoutRoute component={Auth} />}
      </Route>
      <Route path="/auth/login">
        {() => <AppLayoutRoute component={Login} />}
      </Route>
      <Route path="/auth/register">
        {() => <AppLayoutRoute component={Register} />}
      </Route>
      <Route path="/auth/forgot-password">
        {() => <AppLayoutRoute component={ForgotPassword} />}
      </Route>
      <Route path="/auth/reset-password">
        {() => <AppLayoutRoute component={ResetPassword} />}
      </Route>
      <Route path="/auth/loading-verification">
        {() => <AppLayoutRoute component={LoadingVerification} />}
      </Route>
      <Route path="/privacy">
        {() => <AppLayoutRoute component={Privacy} />}
      </Route>
      <Route path="/terms">
        {() => <AppLayoutRoute component={Terms} />}
      </Route>
      <Route path="/docs">
        {() => <AppLayoutRoute component={Docs} />}
      </Route>
      <Route path="/models/:id">
        {() => <AppLayoutRoute component={ModelDetail} />}
      </Route>
      <Route path="/models">
        {() => <AppLayoutRoute component={ModelsPage} />}
      </Route>
      <Route path="/pricing">
        {() => <AppLayoutRoute component={Pricing} />}
      </Route>
      <Route path="/data/leaderboards">
        {() => <AppLayoutRoute component={Leaderboards} />}
      </Route>

      {/* Protected routes */}
      <Route path="/dashboard">
        {() => <ProtectedAppLayoutRoute component={Dashboard} />}
      </Route>
      <Route path="/playground">
        {() => <ProtectedAppLayoutRoute component={Playground} />}
      </Route>
      <Route path="/playground/:convId">
        {() => <ProtectedAppLayoutRoute component={Playground} />}
      </Route>
      <Route path="/api-keys">
        {() => <ProtectedAppLayoutRoute component={ApiKeys} />}
      </Route>
      <Route path="/providers">
        {() => <ProtectedAppLayoutRoute component={ProvidersPage} />}
      </Route>
      <Route path="/logs">
        {() => <ProtectedAppLayoutRoute component={UsageLogs} />}
      </Route>
      <Route path="/account">
        {() => <ProtectedAppLayoutRoute component={Account} />}
      </Route>
      <Route path="/account/:section">
        {() => <ProtectedAppLayoutRoute component={Account} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <WorkspaceProvider>
          <Router />
        </WorkspaceProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
