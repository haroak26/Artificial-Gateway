import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { WorkspaceLayout } from "@/components/WorkspaceLayout";

import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import LoadingVerification from "@/pages/LoadingVerification";
import Dashboard from "@/pages/Dashboard";
import Activity from "@/pages/Activity";
import Analytics from "@/pages/Analytics";
import Usage from "@/pages/Usage";
import UsageLogs from "@/pages/UsageLogs";
import Tracking from "@/pages/Tracking";
import Team from "@/pages/Team";
import Policy from "@/pages/Policy";
import SLA from "@/pages/SLA";
import Anomalies from "@/pages/Anomalies";
import Deployment from "@/pages/Deployment";
import AcceptInvitation from "@/pages/AcceptInvitation";
import Billing from "@/pages/Billing";
import Settings from "@/pages/Settings";
import ApiKeys from "@/pages/ApiKeys";
import CreateApiKey from "@/pages/CreateApiKey";
import Playground from "@/pages/Playground";
import ModelsPage from "@/pages/Models";
import ModelDetail from "@/pages/ModelDetail";
import ProvidersPage from "@/pages/Providers";
import GatewayHealth from "@/pages/GatewayHealth";
import Cache from "@/pages/Cache";
import Guardrails from "@/pages/Guardrails";
import Leaderboards from "@/pages/Leaderboards";
import ModelAnalysis from "@/pages/ModelAnalysis";
import Benchmarks from "@/pages/Benchmarks";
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

function ProtectedWorkspaceLayoutRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <WorkspaceLayout>
      <ProtectedRoute component={Component} />
    </WorkspaceLayout>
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
      <Route path="/data/model-analysis">
        {() => <AppLayoutRoute component={ModelAnalysis} />}
      </Route>
      <Route path="/data/benchmarks">
        {() => <AppLayoutRoute component={Benchmarks} />}
      </Route>

      {/* Protected routes - workspace pages with sidebar */}
      <Route path="/home">
        {() => <ProtectedWorkspaceLayoutRoute component={Dashboard} />}
      </Route>
      <Route path="/dashboard">
        {() => {
          window.location.href = "/home";
          return null;
        }}
      </Route>
      <Route path="/activity">
        {() => <ProtectedWorkspaceLayoutRoute component={Activity} />}
      </Route>
      <Route path="/analytics">
        {() => <ProtectedWorkspaceLayoutRoute component={Analytics} />}
      </Route>
      <Route path="/usage">
        {() => <ProtectedWorkspaceLayoutRoute component={Usage} />}
      </Route>
      <Route path="/logs">
        {() => <ProtectedWorkspaceLayoutRoute component={UsageLogs} />}
      </Route>
      <Route path="/tracking">
        {() => <ProtectedWorkspaceLayoutRoute component={Tracking} />}
      </Route>
      <Route path="/team">
        {() => <ProtectedWorkspaceLayoutRoute component={Team} />}
      </Route>
      <Route path="/deployment">
        {() => <ProtectedWorkspaceLayoutRoute component={Deployment} />}
      </Route>
      <Route path="/billing">
        {() => <ProtectedWorkspaceLayoutRoute component={Billing} />}
      </Route>
      <Route path="/settings">
        {() => <ProtectedWorkspaceLayoutRoute component={Settings} />}
      </Route>
      <Route path="/api-keys/create">
        {() => <ProtectedWorkspaceLayoutRoute component={CreateApiKey} />}
      </Route>
      <Route path="/api-keys">
        {() => <ProtectedWorkspaceLayoutRoute component={ApiKeys} />}
      </Route>
      <Route path="/gateway/health">
        {() => <ProtectedWorkspaceLayoutRoute component={GatewayHealth} />}
      </Route>
      <Route path="/policy">
        {() => <ProtectedWorkspaceLayoutRoute component={Policy} />}
      </Route>
      <Route path="/sla">
        {() => <ProtectedWorkspaceLayoutRoute component={SLA} />}
      </Route>
      <Route path="/anomalies">
        {() => <ProtectedWorkspaceLayoutRoute component={Anomalies} />}
      </Route>
      <Route path="/guardrails">
        {() => <ProtectedWorkspaceLayoutRoute component={Guardrails} />}
      </Route>
      <Route path="/firewall">
        {() => {
          window.location.href = "/guardrails";
          return null;
        }}
      </Route>
      <Route path="/cache">
        {() => <ProtectedWorkspaceLayoutRoute component={Cache} />}
      </Route>
      <Route path="/account">
        {() => <ProtectedWorkspaceLayoutRoute component={Account} />}
      </Route>
      <Route path="/account/:section">
        {() => <ProtectedWorkspaceLayoutRoute component={Account} />}
      </Route>

      {/* Protected routes - standalone pages with top nav */}
      <Route path="/playground">
        {() => <ProtectedAppLayoutRoute component={Playground} />}
      </Route>
      <Route path="/playground/:convId">
        {() => <ProtectedAppLayoutRoute component={Playground} />}
      </Route>
      <Route path="/providers">
        {() => <ProtectedAppLayoutRoute component={ProvidersPage} />}
      </Route>

      <Route path="/invitations/accept">
        {() => <AcceptInvitation />}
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
