import { Link, useLocation } from "wouter";
import { Dumbbell, LineChart, Calculator, Menu, Utensils, History, UserRound, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const navigation = [
    { name: "My Plan", href: "/plan", icon: Dumbbell },
    { name: "Diet Plan", href: "/diet", icon: Utensils },
    { name: "Progress", href: "/progress", icon: LineChart },
    { name: "History", href: "/history", icon: History },
    { name: "Calculator", href: "/calculator", icon: Calculator },
    { name: "My Profile", href: "/profile", icon: UserRound },
    { name: "Saved Plans", href: "/saved-plans", icon: Bookmark },
  ];
  const links = navigation.map(item => <Link key={item.name} href={item.href} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${location === item.href ? "bg-primary text-primary-foreground font-semibold" : "text-muted-foreground hover:bg-secondary hover:text-foreground font-medium"}`}><item.icon className="w-5 h-5" />{item.name}</Link>);
  const account = <div className="mt-6 border-t border-border pt-4"><p className="truncate text-xs text-muted-foreground">{user?.email}</p><Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => void logout()}>Sign out</Button></div>;

  return <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
    <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-card"><div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center"><Dumbbell className="w-5 h-5 text-white" /></div><span className="font-display font-bold text-xl tracking-tight">FITGENIE</span></div><Sheet><SheetTrigger asChild><Button variant="ghost" size="icon"><Menu className="w-6 h-6" /></Button></SheetTrigger><SheetContent side="left" className="w-64 bg-card border-r-border"><SheetTitle className="sr-only">Navigation Menu</SheetTitle><div className="flex items-center gap-2 mb-8 mt-2"><div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center"><Dumbbell className="w-5 h-5 text-white" /></div><span className="font-display font-bold text-xl tracking-tight">FITGENIE</span></div><nav className="flex flex-col gap-2">{links}</nav>{account}</SheetContent></Sheet></header>
    <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card"><div className="p-6"><div className="flex items-center gap-2 mb-8"><div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_15px_rgba(255,69,0,0.5)]"><Dumbbell className="w-6 h-6 text-white" /></div><span className="font-display font-bold text-2xl tracking-tight">FITGENIE</span></div><nav className="flex flex-col gap-2">{links}</nav></div><div className="mt-auto p-6 text-xs text-muted-foreground">{account}<p className="mt-5">FitGenie AI © 2026</p></div></aside>
    <main className="flex-1 overflow-auto">{children}</main>
  </div>;
}
