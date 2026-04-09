import { Button } from "@/components/ui/button";
import { BarChart3, Bell, FileCheck, Lock, Shield } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export default function LoginPage() {
  const { login, isLoggingIn } = useInternetIdentity();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="w-full max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left side - Branding and features */}
              <div className="space-y-8">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <Shield className="w-9 h-9 text-white" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      WarrantyGuard
                    </h1>
                    <p className="text-muted-foreground text-sm">
                      Система управления гарантиями
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h2 className="text-3xl font-bold text-foreground">
                    Централизованный контроль гарантийного оборудования
                  </h2>
                  <p className="text-lg text-muted-foreground">
                    Профессиональная платформа для учета оборудования,
                    мониторинга сроков гарантии и управления гарантийными
                    случаями
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex gap-3 p-4 rounded-xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border border-border">
                    <FileCheck className="w-6 h-6 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-sm mb-1">
                        Учет оборудования
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Полная информация об активах и документах
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 p-4 rounded-xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border border-border">
                    <Bell className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-sm mb-1">
                        Уведомления
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Автоматические напоминания о сроках
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 p-4 rounded-xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border border-border">
                    <Lock className="w-6 h-6 text-purple-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-sm mb-1">
                        Безопасность
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Защита данных на блокчейне IC
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 p-4 rounded-xl bg-white/50 dark:bg-gray-800/50 backdrop-blur border border-border">
                    <BarChart3 className="w-6 h-6 text-pink-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-sm mb-1">Аналитика</h3>
                      <p className="text-xs text-muted-foreground">
                        Отчеты и статистика по оборудованию
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right side - Login card */}
              <div className="flex items-center justify-center">
                <div className="w-full max-w-md">
                  <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 border border-border">
                    <div className="text-center space-y-6">
                      <div className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-2xl flex items-center justify-center">
                        <Shield className="w-10 h-10 text-blue-600 dark:text-blue-400" />
                      </div>

                      <div>
                        <h3 className="text-2xl font-bold mb-2">
                          Добро пожаловать
                        </h3>
                        <p className="text-muted-foreground">
                          Войдите для доступа к системе управления гарантиями
                        </p>
                      </div>

                      <Button
                        onClick={login}
                        disabled={isLoggingIn}
                        size="lg"
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg"
                      >
                        {isLoggingIn
                          ? "Вход..."
                          : "Войти через Internet Identity"}
                      </Button>

                      <p className="text-xs text-muted-foreground">
                        Используется безопасная аутентификация Internet Computer
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-sm text-muted-foreground">
          <p>
            © 2025. Built with ❤️ using{" "}
            <a
              href="https://caffeine.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
