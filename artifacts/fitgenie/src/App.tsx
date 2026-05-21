import { Switch, Route, Router as WouterRouter } from "wouter";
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
import { Layout } from "@/components/layout";
import { useAuth } from "@workspace/replit-auth-web";
import { Dumbbell } from "lucide-react";

const queryClient = new QueryClient();

function LoginGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#0d0d0f" }}>
        <div className="flex flex-col items-center gap-4">
          <Dumbbell className="w-10 h-10 animate-pulse" style={{ color: "#ff4500" }} />
          <p className="text-muted-foreground text-sm font-medium tracking-wide uppercase">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ backgroundColor: "#0d0d0f" }}>
        {/* Background gym silhouettes */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute inset-0 z-10"
            style={{ background: "radial-gradient(ellipse 60% 60% at 50% 50%, transparent 20%, rgba(13,13,15,0.9) 70%, #0d0d0f 100%)" }}
          />
          <svg className="absolute -left-16 top-12 opacity-[0.06] -rotate-12" style={{ width: "420px", height: "420px" }} viewBox="0 0 100 40" fill="white">
            <rect x="0" y="16" width="8" height="8" rx="1" />
            <rect x="0" y="12" width="8" height="4" rx="1" />
            <rect x="0" y="24" width="8" height="4" rx="1" />
            <rect x="8" y="18" width="6" height="4" rx="1" />
            <rect x="14" y="19" width="72" height="2" rx="1" />
            <rect x="86" y="18" width="6" height="4" rx="1" />
            <rect x="92" y="16" width="8" height="8" rx="1" />
            <rect x="92" y="12" width="8" height="4" rx="1" />
            <rect x="92" y="24" width="8" height="4" rx="1" />
          </svg>
          <svg className="absolute -right-32 -top-16 opacity-[0.05] rotate-45" style={{ width: "500px", height: "500px" }} viewBox="0 0 120 24" fill="white">
            <rect x="0" y="10" width="120" height="4" rx="2" />
            <rect x="12" y="4" width="6" height="16" rx="2" />
            <rect x="18" y="2" width="6" height="20" rx="2" />
            <rect x="96" y="2" width="6" height="20" rx="2" />
            <rect x="102" y="4" width="6" height="16" rx="2" />
          </svg>
          <svg className="absolute -right-8 -bottom-16 rotate-12 opacity-[0.07]" style={{ width: "340px", height: "340px", color: "rgba(255,69,0,0.6)" }} viewBox="0 0 60 72" fill="currentColor">
            <path d="M30 2 C20 2 14 8 14 16 C14 20 16 24 20 27 L16 36 C12 44 10 52 10 56 C10 65 19 70 30 70 C41 70 50 65 50 56 C50 52 48 44 44 36 L40 27 C44 24 46 20 46 16 C46 8 40 2 30 2 Z" />
            <circle cx="30" cy="14" r="7" fill="#0d0d0f" />
          </svg>
        </div>

        {/* Login card */}
        <div className="relative z-20 flex flex-col items-center gap-8 p-8 text-center max-w-sm w-full mx-4">
          <div className="flex flex-col items-center gap-4">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(255,69,0,0.1)", border: "1px solid rgba(255,69,0,0.25)" }}
            >
              <Dumbbell className="w-10 h-10" style={{ color: "#ff4500" }} />
            </div>
            <div>
              <h1 className="text-4xl font-display font-black tracking-tight text-foreground">
                FIT<span style={{ color: "#ff4500" }}>GENIE</span>
              </h1>
              <p className="text-muted-foreground text-sm mt-1">AI-powered fitness, built for you</p>
            </div>
          </div>

          <div className="w-full space-y-3">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Track workouts, generate personalized plans, monitor PRs and streaks — all in one place.
            </p>
          </div>

          <div className="w-full space-y-3">
            <button
              onClick={login}
              className="w-full h-12 rounded-xl font-bold text-sm uppercase tracking-wider transition-all duration-200 hover:opacity-90 active:scale-95"
              style={{
                background: "#ff4500",
                color: "white",
                boxShadow: "0 0 30px rgba(255,69,0,0.35)",
              }}
            >
              Log In to Continue
            </button>
            <p className="text-xs text-muted-foreground">
              Your data is private and tied to your account.
            </p>
          </div>

          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <div className="flex flex-col items-center gap-1">
              <span className="text-lg font-bold text-foreground">AI</span>
              <span>Workout Plans</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex flex-col items-center gap-1">
              <span className="text-lg font-bold text-foreground">PR</span>
              <span>Tracker</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex flex-col items-center gap-1">
              <span className="text-lg font-bold" style={{ color: "#ff4500" }}>12</span>
              <span>Week Streaks</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/plan">
        <Layout><Plan /></Layout>
      </Route>
      <Route path="/diet">
        <Layout><Diet /></Layout>
      </Route>
      <Route path="/progress">
        <Layout><Progress /></Layout>
      </Route>
      <Route path="/history">
        <Layout><HistoryPage /></Layout>
      </Route>
      <Route path="/calculator">
        <Layout><Calculator /></Layout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <LoginGate>
            <Router />
          </LoginGate>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
