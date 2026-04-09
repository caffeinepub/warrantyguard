import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Clock, TrendingDown } from "lucide-react";
import { useState } from "react";
import { useGetAllEquipment } from "../hooks/useQueries";

export default function MonitoringPage() {
  const { data: equipment = [] } = useGetAllEquipment();
  const [activeTab, setActiveTab] = useState("30");

  const now = Date.now();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  const sixtyDays = 60 * 24 * 60 * 60 * 1000;
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;

  const expiring30 = equipment.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry > 0 && timeUntilExpiry <= thirtyDays;
  });

  const expiring60 = equipment.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry > thirtyDays && timeUntilExpiry <= sixtyDays;
  });

  const expiring90 = equipment.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry > sixtyDays && timeUntilExpiry <= ninetyDays;
  });

  const expired = equipment.filter((eq) => {
    const timeUntilExpiry = Number(eq.warrantyEndDate) / 1000000 - now;
    return timeUntilExpiry <= 0;
  });

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const expiredThisMonth = expired.filter((eq) => {
    const expDate = new Date(Number(eq.warrantyEndDate) / 1000000);
    return (
      expDate.getMonth() === currentMonth &&
      expDate.getFullYear() === currentYear
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Мониторинг гарантий</h1>
        <p className="text-muted-foreground">
          Отслеживание сроков истечения гарантий
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">30 дней</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {expiring30.length}
            </div>
            <p className="text-xs text-muted-foreground">Критический срок</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">60 дней</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {expiring60.length}
            </div>
            <p className="text-xs text-muted-foreground">Требует внимания</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">90 дней</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {expiring90.length}
            </div>
            <p className="text-xs text-muted-foreground">Планирование</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Просрочено в этом месяце
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {expiredThisMonth.length}
            </div>
            <p className="text-xs text-muted-foreground">Текущий месяц</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Истекающие гарантии</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="30">
                30 дней ({expiring30.length})
              </TabsTrigger>
              <TabsTrigger value="60">
                60 дней ({expiring60.length})
              </TabsTrigger>
              <TabsTrigger value="90">
                90 дней ({expiring90.length})
              </TabsTrigger>
              <TabsTrigger value="expired">
                Просрочено ({expired.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="30">
              <EquipmentTable equipment={expiring30} variant="critical" />
            </TabsContent>

            <TabsContent value="60">
              <EquipmentTable equipment={expiring60} variant="warning" />
            </TabsContent>

            <TabsContent value="90">
              <EquipmentTable equipment={expiring90} variant="info" />
            </TabsContent>

            <TabsContent value="expired">
              <EquipmentTable equipment={expired} variant="expired" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function EquipmentTable({
  equipment,
  variant,
}: {
  equipment: any[];
  variant: "critical" | "warning" | "info" | "expired";
}) {
  if (equipment.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p>Нет оборудования в этой категории</p>
      </div>
    );
  }

  const getBadgeColor = () => {
    switch (variant) {
      case "critical":
        return "bg-red-600";
      case "warning":
        return "bg-orange-600";
      case "info":
        return "bg-yellow-600";
      case "expired":
        return "destructive";
    }
  };

  return (
    <div className="rounded-md border mt-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Название</TableHead>
            <TableHead>Модель</TableHead>
            <TableHead>Серийный номер</TableHead>
            <TableHead>Поставщик</TableHead>
            <TableHead>Дата окончания</TableHead>
            <TableHead>Осталось дней</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {equipment.map((eq) => {
            const warrantyEndDate = new Date(
              Number(eq.warrantyEndDate) / 1000000,
            );
            const daysRemaining = Math.ceil(
              (warrantyEndDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
            );

            return (
              <TableRow key={eq.id}>
                <TableCell className="font-medium">{eq.name}</TableCell>
                <TableCell>{eq.model}</TableCell>
                <TableCell>{eq.serialNumber}</TableCell>
                <TableCell>{eq.supplier.name}</TableCell>
                <TableCell>
                  {warrantyEndDate.toLocaleDateString("ru-RU")}
                </TableCell>
                <TableCell>
                  <Badge className={getBadgeColor()}>
                    {daysRemaining > 0 ? `${daysRemaining} дн.` : "Просрочено"}
                  </Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
