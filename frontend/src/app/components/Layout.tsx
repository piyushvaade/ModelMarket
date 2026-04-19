import { motion, AnimatePresence } from "motion/react";
import { Outlet, Link, useLocation } from "react-router";
import { Compass, Activity, Package, DollarSign, Plus, Wallet, Bell, Settings, LayoutDashboard } from "lucide-react";
import { useWallet } from "../contexts/WalletContext";
import { Button } from "./ui/Button";
import { WalletDialog } from "./WalletDialog";
import { useState } from "react";
import { cn } from "../lib/utils";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { path: "/", label: "Explore", icon: Compass },
  { path: "/playground", label: "Playground", icon: LayoutDashboard },
  { path: "/activity", label: "My Activity", icon: Activity },
  { path: "/my-models", label: "My Models", icon: Package },
  { path: "/earnings", label: "Earnings", icon: DollarSign },
];

export function Layout() {
  const { isConnected, address, showWalletDialog, setShowWalletDialog } = useWallet();
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex min-h-screen bg-background mesh-gradient selection:bg-primary/20">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-sidebar-border bg-sidebar-bg/60 backdrop-blur-xl">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center px-6 border-b border-sidebar-border/50">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="rounded-xl bg-primary p-2 shadow-lg shadow-primary/20 transition-all group-hover:scale-110 group-hover:rotate-3">
                <Package className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-black text-xl tracking-tighter bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
                ModelMarket
              </span>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-8 relative">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link key={item.path} to={item.path} className="relative block group">
                  <button
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition-all duration-300 relative z-10",
                      active
                        ? "text-primary"
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                    )}
                  >
                    <Icon className={cn("h-5 w-5 transition-transform duration-300", active ? "text-primary scale-110" : "text-muted-foreground group-hover:scale-110")} />
                    <span>{item.label}</span>
                    
                    {active && (
                      <motion.div
                        layoutId="active-nav"
                        className="absolute inset-0 bg-primary/10 rounded-xl -z-10 border border-primary/20 shadow-[0_0_20px_rgba(91,95,237,0.1)]"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </button>
                </Link>
              );
            })}

            <div className="pt-6 px-2">
              <Link to="/publish">
                <Button size="lg" className="w-full justify-center rounded-2xl shadow-xl shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all font-bold">
                  <Plus className="h-5 w-5 mr-2" />
                  Publish Model
                </Button>
              </Link>
            </div>
          </nav>

          {/* Footer */}
          <div className="border-t border-sidebar-border/50 p-4 space-y-1">
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all group">
              <Settings className="h-5 w-5 group-hover:rotate-45 transition-transform duration-500" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-border/40 bg-background/60 backdrop-blur-md">
          <div className="flex h-16 items-center justify-end px-8 gap-5">
            <ThemeToggle />
            <button className="flex items-center justify-center h-10 w-10 rounded-full hover:bg-accent transition-all hover:scale-105 active:scale-95 group relative">
              <Bell className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
              <div className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-destructive border-2 border-background" />
            </button>

            {isConnected ? (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => setShowWalletDialog(true)}
                className="flex items-center gap-3 rounded-full border border-primary/20 bg-primary/5 px-5 py-2.5 text-sm font-bold transition-all hover:bg-primary/10 hover:border-primary/40 premium-shadow group"
              >
                <div className="h-2.5 w-2.5 rounded-full bg-success shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                <Wallet className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" />
                <span className="font-mono text-xs text-primary">{address}</span>
              </motion.button>
            ) : (
              <Button onClick={() => setShowWalletDialog(true)} className="rounded-full px-8 shadow-lg shadow-primary/20 button-tactile font-bold">
                <Wallet className="h-4 w-4 mr-2" />
                Connect Wallet
              </Button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-8 relative min-h-[calc(100vh-64px)] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <WalletDialog open={showWalletDialog} onClose={() => setShowWalletDialog(false)} />
    </div>
  );
}
