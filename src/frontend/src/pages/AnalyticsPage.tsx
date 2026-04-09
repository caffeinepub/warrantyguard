import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CaseStatus } from "../backend";
import {
  useGetAllEquipment,
  useGetAllWarrantyCases,
} from "../hooks/useQueries";

export default function AnalyticsPage() {
  const { data: equipment = [] } = useGetAllEquipment();
  const { data: warrantyCases = [] } = useGetAllWarrantyCases();

  // Supplier statistics
  const supplierStats = equipment.reduce(
    (acc, eq) => {
      const supplier = eq.supplier.name;
      if (!acc[supplier]) {
        acc[supplier] = 0;
      }
      acc[supplier]++;
      return acc;
    },
    {} as Record<string, number>,
  );

  const supplierData = Object.entries(supplierStats).map(([name, count]) => ({
    name,
    count,
  }));

  // Warranty status distribution
  const now = Date.now();
  const active = equipment.filter(
    (eq) => Number(eq.warrantyEndDate) / 1000000 > now,
  ).length;
  const expired = equipment.filter(
    (eq) => Number(eq.warrantyEndDate) / 1000000 <= now,
  ).length;

  const warrantyStatusData = [
    { name: "Активна", value: active },
    { name: "Просрочена", value: expired },
  ];

  // Case status distribution
  const caseStatusData = [
    {
      name: "Открыто",
      value: warrantyCases.filter((c) => c.status === CaseStatus.open).length,
    },
    {
      name: "В работе",
      value: warrantyCases.filter((c) => c.status === CaseStatus.inProgress)
        .length,
    },
    {
      name: "Завершено",
      value: warrantyCases.filter((c) => c.status === CaseStatus.completed)
        .length,
    },
    {
      name: "Отклонено",
      value: warrantyCases.filter((c) => c.status === CaseStatus.rejected)
        .length,
    },
  ];

  const COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#ef4444"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Аналитика</h1>
        <p className="text-muted-foreground">
          Статистика и отчеты по оборудованию
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Оборудование по поставщикам</CardTitle>
          </CardHeader>
          <CardContent>
            {supplierData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Нет данных
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={supplierData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#3b82f6" name="Количество" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Статус гарантий</CardTitle>
          </CardHeader>
          <CardContent>
            {warrantyStatusData.every((d) => d.value === 0) ? (
              <div className="text-center py-8 text-muted-foreground">
                Нет данных
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={warrantyStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {warrantyStatusData.map((_entry, index) => (
                      <Cell
                        key={`cell-${warrantyStatusData[index]?.name ?? index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Статус гарантийных случаев</CardTitle>
          </CardHeader>
          <CardContent>
            {caseStatusData.every((d) => d.value === 0) ? (
              <div className="text-center py-8 text-muted-foreground">
                Нет данных
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={caseStatusData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="value" fill="#6366f1" name="Количество" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
