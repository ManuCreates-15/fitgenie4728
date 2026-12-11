import { Switch, Route, Router as WouterRouter, Link, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Plan from "@/pages/plan";
import Diet from "@/pages/diet";
import Progress from "@/pages/progress";
import Calculator from "@/pages/calculator";
import HistoryPage from "@/pages/history";
import Admin from "@/pages/admin";
import ProfilePage from "@/pages/profile";
import SavedPlansPage from "@/pages/saved-plans";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";

const queryClient = new QueryClient();

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  if (isLoading) return <div className="min-h-screen grid place-items-center bg-background text-muted-foreground">Loading your FitGenie account…</div>;
  if (!isAuthenticated) return <Redirect to="/" />;
  return <Layout>{children}</Layout>;
}

function Router() {
  return <><Switch>
    <Route path="/" component={Home} />
    <Route path="/admin" component={Admin} />
    <Route path="/plan"><ProtectedLayout><Plan /></ProtectedLayout></Route>
    <Route path="/diet"><ProtectedLayout><Diet /></ProtectedLayout></Route>
    <Route path="/progress"><ProtectedLayout><Progress /></ProtectedLayout></Route>
    <Route path="/history"><ProtectedLayout><HistoryPage /></ProtectedLayout></Route>
    <Route path="/profile"><ProtectedLayout><ProfilePage /></ProtectedLayout></Route>
    <Route path="/saved-plans"><ProtectedLayout><SavedPlansPage /></ProtectedLayout></Route>
    <Route path="/calculator"><ProtectedLayout><Calculator /></ProtectedLayout></Route>
    <Route component={NotFound} />
  </Switch><Link href="/admin" className="fixed right-4 top-4 z-50 rounded-full border border-primary/30 bg-card/90 px-4 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur hover:bg-primary hover:text-primary-foreground">Admin</Link></>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}
export default App;
