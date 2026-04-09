import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  FileSignature,
  Package,
  TrendingUp,
} from "lucide-react";
import { CaseStatus } from "../backend";
import {
  useGetAllContracts,
  useGetAllEquipment,
  useGetAllWarrantyCases,
} from "../hooks/useQueries";

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data: equipment = [] } = useGetAllEquipment();
  const { data: warrantyCases = [] } = useGetAllWarrantyCases();
  const { data: contracts = [] } = useGetAllContracts();

  const now = Date.now();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  const sixtyDays = 60 * 24 * 60 * 60 * 1000;
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;

  const expiringSoon = equipment.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry > 0 && timeUntilExpiry <= ninetyDays;
  });

  const expired = equipment.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry <= 0;
  });

  const expiring30 = expiringSoon.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry <= thirtyDays;
  });

  const expiring60 = expiringSoon.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry > thirtyDays && timeUntilExpiry <= sixtyDays;
  });

  const expiring90 = expiringSoon.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry > sixtyDays && timeUntilExpiry <= ninetyDays;
  });

  const openCases = warrantyCases.filter(
    (c) => c.status === CaseStatus.open,
  ).length;
  const inProgressCases = warrantyCases.filter(
    (c) => c.status === CaseStatus.inProgress,
  ).length;

  // Contract-based warranty analytics
  const contractStats = contracts
    .map((contract) => {
      const contractEquipment = equipment.filter(
        (eq) => eq.contractId === contract.contractId,
      );
      const active = contractEquipment.filter(
        (eq) => Number(eq.warrantyEndDate) / 1000000 > now,
      ).length;
      const expired = contractEquipment.filter(
        (eq) => Number(eq.warrantyEndDate) / 1000000 <= now,
      ).length;
      return { contract, total: contractEquipment.length, active, expired };
    })
    .filter((stat) => stat.total > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Панель управления</h1>
        <p className="text-muted-foreground">
          Обзор состояния гарантийного оборудования
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Всего оборудования
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.length}</div>
            <p className="text-xs text-muted-foreground">Активов в системе</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Истекает скоро
            </CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {expiringSoon.length}
            </div>
            <p className="text-xs text-muted-foreground">В течение 90 дней</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Просрочено</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {expired.length}
            </div>
            <p className="text-xs text-muted-foreground">Гарантия истекла</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Активные случаи
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {openCases + inProgressCases}
            </div>
            <p className="text-xs text-muted-foreground">
              Гарантийных обращений
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Expiring warranties breakdown */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Истекает через 30 дней</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600 mb-2">
              {expiring30.length}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ to: "/monitoring" })}
              className="w-full"
            >
              Просмотреть
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Истекает через 60 дней</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600 mb-2">
              {expiring60.length}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ to: "/monitoring" })}
              className="w-full"
            >
              Просмотреть
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Истекает через 90 дней</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600 mb-2">
              {expiring90.length}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate({ to: "/monitoring" })}
              className="w-full"
            >
              Просмотреть
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Contract-based warranty analytics */}
      {contractStats.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSignature className="h-5 w-5" />
              Аналитика по договорам
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {contractStats.slice(0, 5).map((stat) => (
                <div
                  key={stat.contract.contractId}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => navigate({ to: "/contracts" })}
                  onKeyDown={(e) =>
                    e.key === "Enter" && navigate({ to: "/contracts" })
                  }
                >
                  <div className="flex-1">
                    <p className="font-medium">{stat.contract.contractName}</p>
                    <p className="text-sm text-muted-foreground">
                      {stat.contract.contractId} • {stat.total} единиц
                      оборудования
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {stat.active > 0 && (
                      <Badge
                        variant="outline"
                        className="gap-1 bg-green-50 text-green-700 border-green-200"
                      >
                        <CheckCircle className="w-3 h-3" />
                        {stat.active} активных
                      </Badge>
                    )}
                    {stat.expired > 0 && (
                      <Badge
                        variant="outline"
                        className="gap-1 bg-red-50 text-red-700 border-red-200"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        {stat.expired} истекших
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {contractStats.length > 5 && (
              <Button
                variant="outline"
                className="w-full mt-4"
                onClick={() => navigate({ to: "/contracts" })}
              >
                Показать все договоры
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recent equipment */}
      <Card>
        <CardHeader>
          <CardTitle>Недавно добавленное оборудование</CardTitle>
        </CardHeader>
        <CardContent>
          {equipment.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Оборудование еще не добавлено</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => navigate({ to: "/equipment" })}
              >
                Добавить оборудование
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {equipment.slice(0, 5).map((eq) => {
                const timeUntilExpiry =
                  Number(eq.warrantyEndDate) / 1000000 - now;
                const isExpired = timeUntilExpiry <= 0;
                const isExpiringSoon =
                  timeUntilExpiry > 0 && timeUntilExpiry <= ninetyDays;

                return (
                  <div
                    key={eq.id}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{eq.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {eq.model} • {eq.serialNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isExpired ? (
                        <Badge variant="destructive">Просрочено</Badge>
                      ) : isExpiringSoon ? (
                        <Badge className="bg-yellow-600">Истекает скоро</Badge>
                      ) : (
                        <Badge variant="outline">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Активна
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
