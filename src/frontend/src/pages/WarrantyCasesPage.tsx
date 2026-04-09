import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { WarrantyCase } from "../backend";
import { CaseStatus } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddWarrantyCase,
  useGetAllEquipment,
  useGetAllWarrantyCases,
  useUpdateWarrantyCase,
} from "../hooks/useQueries";

export default function WarrantyCasesPage() {
  const { data: warrantyCases = [] } = useGetAllWarrantyCases();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<WarrantyCase | null>(null);

  const openCases = warrantyCases.filter((c) => c.status === CaseStatus.open);
  const inProgressCases = warrantyCases.filter(
    (c) => c.status === CaseStatus.inProgress,
  );
  const completedCases = warrantyCases.filter(
    (c) => c.status === CaseStatus.completed,
  );
  const rejectedCases = warrantyCases.filter(
    (c) => c.status === CaseStatus.rejected,
  );

  const handleAddClick = () => {
    setSelectedCase(null);
    setDialogOpen(true);
  };

  const handleCaseClick = (warrantyCase: WarrantyCase) => {
    setSelectedCase(warrantyCase);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Гарантийные случаи</h1>
          <p className="text-muted-foreground">
            Управление гарантийными обращениями
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={handleAddClick}
              className="bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              <Plus className="mr-2 h-4 w-4" />
              Создать обращение
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedCase ? "Редактировать обращение" : "Создать обращение"}
              </DialogTitle>
            </DialogHeader>
            <WarrantyCaseForm
              warrantyCase={selectedCase}
              onClose={() => setDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Открыто</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {openCases.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">В работе</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {inProgressCases.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Завершено</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {completedCases.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Отклонено</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {rejectedCases.length}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4">
        {warrantyCases.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Shield className="h-12 w-12 mx-auto mb-3 opacity-50 text-muted-foreground" />
              <p className="text-muted-foreground">
                Гарантийные случаи еще не созданы
              </p>
            </CardContent>
          </Card>
        ) : (
          warrantyCases.map((warrantyCase) => (
            <Card
              key={warrantyCase.id}
              className="cursor-pointer hover:bg-accent/50 transition-colors"
              onClick={() => handleCaseClick(warrantyCase)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base mb-2">
                      Обращение #{warrantyCase.id.slice(-8)}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {warrantyCase.description}
                    </p>
                  </div>
                  <CaseStatusBadge status={warrantyCase.status} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>
                    Создано:{" "}
                    {new Date(
                      Number(warrantyCase.createdAt) / 1000000,
                    ).toLocaleDateString("ru-RU")}
                  </span>
                  <span>
                    Обновлено:{" "}
                    {new Date(
                      Number(warrantyCase.updatedAt) / 1000000,
                    ).toLocaleDateString("ru-RU")}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const statusMap = {
    [CaseStatus.open]: { label: "Открыто", className: "bg-blue-600" },
    [CaseStatus.inProgress]: { label: "В работе", className: "bg-orange-600" },
    [CaseStatus.completed]: { label: "Завершено", className: "bg-green-600" },
    [CaseStatus.rejected]: { label: "Отклонено", className: "bg-red-600" },
  };

  const statusInfo = statusMap[status];

  return <Badge className={statusInfo.className}>{statusInfo.label}</Badge>;
}

function WarrantyCaseForm({
  warrantyCase,
  onClose,
}: {
  warrantyCase: WarrantyCase | null;
  onClose: () => void;
}) {
  const { identity } = useInternetIdentity();
  const { data: equipment = [] } = useGetAllEquipment();
  const addWarrantyCase = useAddWarrantyCase();
  const updateWarrantyCase = useUpdateWarrantyCase();

  const [formData, setFormData] = useState({
    equipmentId: warrantyCase?.equipmentId || "",
    description: warrantyCase?.description || "",
    status: warrantyCase?.status || CaseStatus.open,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identity) {
      toast.error("Необходима авторизация");
      return;
    }

    if (!formData.equipmentId) {
      toast.error("Выберите оборудование");
      return;
    }

    const now = BigInt(Date.now() * 1000000);
    const caseData: WarrantyCase = {
      id:
        warrantyCase?.id ||
        `case-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      equipmentId: formData.equipmentId,
      description: formData.description,
      status: formData.status,
      createdAt: warrantyCase?.createdAt || now,
      updatedAt: now,
      createdBy: warrantyCase?.createdBy || identity.getPrincipal(),
      communicationHistory: warrantyCase?.communicationHistory || [],
      documents: warrantyCase?.documents || [],
    };

    try {
      if (warrantyCase) {
        await updateWarrantyCase.mutateAsync(caseData);
        toast.success("Обращение обновлено");
      } else {
        await addWarrantyCase.mutateAsync(caseData);
        toast.success("Обращение создано");
      }
      onClose();
    } catch (error) {
      toast.error("Ошибка при сохранении");
      console.error(error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="equipment">Оборудование *</Label>
        <Select
          value={formData.equipmentId}
          onValueChange={(value) =>
            setFormData({ ...formData, equipmentId: value })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Выберите оборудование" />
          </SelectTrigger>
          <SelectContent>
            {equipment.map((eq) => (
              <SelectItem key={eq.id} value={eq.id}>
                {eq.name} - {eq.model} ({eq.serialNumber})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Описание проблемы *</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) =>
            setFormData({ ...formData, description: e.target.value })
          }
          rows={5}
          required
        />
      </div>

      {warrantyCase && (
        <div className="space-y-2">
          <Label htmlFor="status">Статус</Label>
          <Select
            value={formData.status}
            onValueChange={(value) =>
              setFormData({ ...formData, status: value as CaseStatus })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CaseStatus.open}>Открыто</SelectItem>
              <SelectItem value={CaseStatus.inProgress}>В работе</SelectItem>
              <SelectItem value={CaseStatus.completed}>Завершено</SelectItem>
              <SelectItem value={CaseStatus.rejected}>Отклонено</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Отмена
        </Button>
        <Button
          type="submit"
          disabled={addWarrantyCase.isPending || updateWarrantyCase.isPending}
          className="bg-gradient-to-r from-blue-600 to-indigo-600"
        >
          {addWarrantyCase.isPending || updateWarrantyCase.isPending
            ? "Сохранение..."
            : "Сохранить"}
        </Button>
      </div>
    </form>
  );
}
