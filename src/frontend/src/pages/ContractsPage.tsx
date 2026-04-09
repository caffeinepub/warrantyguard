import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import {
  AlertTriangle,
  CalendarIcon,
  CheckCircle,
  Edit,
  FileSignature,
  Package,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Contract } from "../backend";
import {
  useAddContract,
  useDeleteContract,
  useGetAllContracts,
  useGetAllEquipment,
  useGetEquipmentByContract,
  useGetExpiredAndActiveByContract,
  useUpdateContract,
} from "../hooks/useQueries";

export default function ContractsPage() {
  const { data: contracts = [], isLoading } = useGetAllContracts();
  const { data: allEquipment = [] } = useGetAllEquipment();
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(
    null,
  );

  const filteredContracts = contracts.filter(
    (contract) =>
      contract.contractName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.contractId.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleAddClick = () => {
    setEditingContract(null);
    setDialogOpen(true);
  };

  const handleEditClick = (contract: Contract) => {
    setEditingContract(contract);
    setDialogOpen(true);
  };

  const handleViewDetails = (contract: Contract) => {
    setSelectedContract(contract);
    setDetailsDialogOpen(true);
  };

  const getContractEquipmentCount = (contractId: string) => {
    return allEquipment.filter((eq) => eq.contractId === contractId).length;
  };

  const getContractWarrantyStats = (contractId: string) => {
    const equipment = allEquipment.filter((eq) => eq.contractId === contractId);
    const now = Date.now();
    const active = equipment.filter(
      (eq) => Number(eq.warrantyEndDate) / 1000000 > now,
    ).length;
    const expired = equipment.filter(
      (eq) => Number(eq.warrantyEndDate) / 1000000 <= now,
    ).length;
    return { active, expired };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Договоры</h1>
          <p className="text-muted-foreground">
            Управление договорами и связанным оборудованием
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={handleAddClick}
              className="bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              <Plus className="mr-2 h-4 w-4" />
              Добавить договор
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingContract ? "Редактировать договор" : "Добавить договор"}
              </DialogTitle>
            </DialogHeader>
            <ContractForm
              contract={editingContract}
              onClose={() => setDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по названию или номеру договора..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Загрузка...
            </div>
          ) : filteredContracts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileSignature className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Договоры не найдены</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Номер договора</TableHead>
                    <TableHead>Название</TableHead>
                    <TableHead>Дата начала</TableHead>
                    <TableHead>Дата окончания</TableHead>
                    <TableHead>Оборудование</TableHead>
                    <TableHead>Гарантии</TableHead>
                    <TableHead className="text-right">Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContracts.map((contract) => {
                    const startDate = new Date(
                      Number(contract.startDate) / 1000000,
                    );
                    const endDate = new Date(
                      Number(contract.endDate) / 1000000,
                    );
                    const equipmentCount = getContractEquipmentCount(
                      contract.contractId,
                    );
                    const { active, expired } = getContractWarrantyStats(
                      contract.contractId,
                    );

                    return (
                      <TableRow
                        key={contract.contractId}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleViewDetails(contract)}
                      >
                        <TableCell className="font-medium">
                          {contract.contractId}
                        </TableCell>
                        <TableCell>{contract.contractName}</TableCell>
                        <TableCell>
                          {startDate.toLocaleDateString("ru-RU")}
                        </TableCell>
                        <TableCell>
                          {endDate.toLocaleDateString("ru-RU")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="gap-1">
                            <Package className="w-3 h-3" />
                            {equipmentCount}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {active > 0 && (
                              <Badge
                                variant="outline"
                                className="gap-1 bg-green-50 text-green-700 border-green-200"
                              >
                                <CheckCircle className="w-3 h-3" />
                                {active}
                              </Badge>
                            )}
                            {expired > 0 && (
                              <Badge
                                variant="outline"
                                className="gap-1 bg-red-50 text-red-700 border-red-200"
                              >
                                <AlertTriangle className="w-3 h-3" />
                                {expired}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell
                          className="text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditClick(contract)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <DeleteContractButton
                              contractId={contract.contractId}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Детали договора</DialogTitle>
          </DialogHeader>
          {selectedContract && <ContractDetails contract={selectedContract} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ContractForm({
  contract,
  onClose,
}: { contract: Contract | null; onClose: () => void }) {
  const addContract = useAddContract();
  const updateContract = useUpdateContract();

  const [startDate, setStartDate] = useState<Date | undefined>(
    contract ? new Date(Number(contract.startDate) / 1000000) : new Date(),
  );
  const [endDate, setEndDate] = useState<Date | undefined>(
    contract ? new Date(Number(contract.endDate) / 1000000) : new Date(),
  );

  const [formData, setFormData] = useState({
    contractId: contract?.contractId || "",
    contractName: contract?.contractName || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      toast.error("Укажите даты начала и окончания договора");
      return;
    }

    if (endDate < startDate) {
      toast.error("Дата окончания не может быть раньше даты начала");
      return;
    }

    const startDateNanos = BigInt(startDate.getTime() * 1000000);
    const endDateNanos = BigInt(endDate.getTime() * 1000000);

    try {
      if (contract) {
        await updateContract.mutateAsync({
          contractId: formData.contractId,
          contractName: formData.contractName,
          startDate: startDateNanos,
          endDate: endDateNanos,
        });
        toast.success("Договор обновлен");
      } else {
        await addContract.mutateAsync({
          contractId: formData.contractId,
          contractName: formData.contractName,
          startDate: startDateNanos,
          endDate: endDateNanos,
        });
        toast.success("Договор добавлен");
      }
      onClose();
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      toast.error(`Ошибка при сохранении: ${errorMessage}`);
      console.error(error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="contractId">Номер договора *</Label>
        <Input
          id="contractId"
          value={formData.contractId}
          onChange={(e) =>
            setFormData({ ...formData, contractId: e.target.value })
          }
          required
          disabled={!!contract}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contractName">Название договора *</Label>
        <Input
          id="contractName"
          value={formData.contractName}
          onChange={(e) =>
            setFormData({ ...formData, contractName: e.target.value })
          }
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Дата начала *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !startDate && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {startDate
                  ? format(startDate, "PPP", { locale: ru })
                  : "Выберите дату"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={setStartDate}
                initialFocus
                locale={ru}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label>Дата окончания *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !endDate && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {endDate
                  ? format(endDate, "PPP", { locale: ru })
                  : "Выберите дату"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={setEndDate}
                initialFocus
                locale={ru}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Отмена
        </Button>
        <Button
          type="submit"
          disabled={addContract.isPending || updateContract.isPending}
          className="bg-gradient-to-r from-blue-600 to-indigo-600"
        >
          {addContract.isPending || updateContract.isPending
            ? "Сохранение..."
            : "Сохранить"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ContractDetails({ contract }: { contract: Contract }) {
  const { data: allEquipment = [] } = useGetAllEquipment();
  const equipment = allEquipment.filter(
    (eq) => eq.contractId === contract.contractId,
  );

  const now = Date.now();
  const activeEquipment = equipment.filter(
    (eq) => Number(eq.warrantyEndDate) / 1000000 > now,
  );
  const expiredEquipment = equipment.filter(
    (eq) => Number(eq.warrantyEndDate) / 1000000 <= now,
  );

  const startDate = new Date(Number(contract.startDate) / 1000000);
  const endDate = new Date(Number(contract.endDate) / 1000000);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Номер договора</p>
          <p className="font-medium">{contract.contractId}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Название</p>
          <p className="font-medium">{contract.contractName}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Дата начала</p>
          <p className="font-medium">{startDate.toLocaleDateString("ru-RU")}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Дата окончания</p>
          <p className="font-medium">{endDate.toLocaleDateString("ru-RU")}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Всего оборудования
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Активные гарантии
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {activeEquipment.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Истекшие гарантии
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {expiredEquipment.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {equipment.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3">
            Оборудование по договору
          </h3>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Название</TableHead>
                  <TableHead>Модель</TableHead>
                  <TableHead>Серийный номер</TableHead>
                  <TableHead>Гарантия до</TableHead>
                  <TableHead>Статус</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {equipment.map((eq) => {
                  const warrantyEndDate = new Date(
                    Number(eq.warrantyEndDate) / 1000000,
                  );
                  const isExpired = warrantyEndDate < new Date();

                  return (
                    <TableRow key={eq.id}>
                      <TableCell className="font-medium">{eq.name}</TableCell>
                      <TableCell>{eq.model}</TableCell>
                      <TableCell>{eq.serialNumber}</TableCell>
                      <TableCell>
                        {warrantyEndDate.toLocaleDateString("ru-RU")}
                      </TableCell>
                      <TableCell>
                        {isExpired ? (
                          <Badge variant="destructive">Просрочено</Badge>
                        ) : (
                          <Badge variant="outline">Активна</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}

function DeleteContractButton({ contractId }: { contractId: string }) {
  const deleteContract = useDeleteContract();

  const handleDelete = async () => {
    if (!confirm("Вы уверены, что хотите удалить этот договор?")) {
      return;
    }

    try {
      await deleteContract.mutateAsync(contractId);
      toast.success("Договор удален");
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      if (
        errorMessage.includes(
          "Невозможно удалить договор: к нему привязано оборудование",
        )
      ) {
        toast.error(
          "Невозможно удалить договор: к нему привязано оборудование",
        );
      } else {
        toast.error("Ошибка при удалении");
      }
      console.error(error);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDelete}
      disabled={deleteContract.isPending}
    >
      <Trash2 className="h-4 w-4 text-destructive" />
    </Button>
  );
}
