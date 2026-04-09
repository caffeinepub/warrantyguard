import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  FileSignature,
  FileText,
  LayoutDashboard,
  Link as LinkIcon,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetCallerUserProfile, useIsCallerAdmin } from "../hooks/useQueries";
import ContentContainer from "./ContentContainer";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const { clear } = useInternetIdentity();
  const queryClient = useQueryClient();
  const { data: userProfile } = useGetCallerUserProfile();
  const { data: isAdmin } = useIsCallerAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = async () => {
    await clear();
    queryClient.clear();
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Панель управления", path: "/" },
    { icon: Package, label: "Оборудование", path: "/equipment" },
    { icon: FileSignature, label: "Договоры", path: "/contracts" },
    { icon: Bell, label: "Мониторинг", path: "/monitoring" },
    { icon: Shield, label: "Гарантийные случаи", path: "/cases" },
    { icon: FileText, label: "Документы", path: "/documents" },
    { icon: BarChart3, label: "Аналитика", path: "/analytics" },
    { icon: Settings, label: "Настройки", path: "/settings" },
  ];

  if (isAdmin) {
    menuItems.push({
      icon: LinkIcon,
      label: "Интеграции",
      path: "/integrations",
    });
    menuItems.push({
      icon: ShieldCheck,
      label: "Администрирование",
      path: "/admin",
    });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg hidden sm:inline">
                WarrantyGuard
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium">{userProfile?.name}</p>
              {userProfile?.department && (
                <p className="text-xs text-muted-foreground">
                  {userProfile.department}
                </p>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-64 border-r bg-background transition-transform duration-300",
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0",
          )}
        >
          <nav className="flex flex-col gap-1 p-4">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.path}
                  variant="ghost"
                  className="justify-start"
                  onClick={() => {
                    navigate({ to: item.path });
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  {item.label}
                </Button>
              );
            })}
          </nav>
        </aside>

        {/* Main content with ContentContainer */}
        <main className="flex-1 p-6">
          <ContentContainer>
            <Outlet />
          </ContentContainer>
        </main>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          onKeyDown={(e) => e.key === "Enter" && setSidebarOpen(false)}
          role="button"
          tabIndex={0}
        />
      )}
    </div>
  );
}
