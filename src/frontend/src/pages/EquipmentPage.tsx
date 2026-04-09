import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  SENTINEL_ALL,
  SENTINEL_NONE,
  ensureValidSelection,
  normalizeFilterOptions,
} from "@/lib/selectOptionSafety";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarIcon,
  Clock,
  Download,
  Edit,
  Filter,
  Package,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { Equipment } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddEquipment,
  useCreateContractFromNumber,
  useDeleteEquipment,
  useExportAllEquipment,
  useExtendEquipmentWarranty,
  useGetAllContracts,
  useGetAllEquipment,
  useGetFilterableFieldValues,
  useIsCallerAdmin,
  useUpdateEquipment,
} from "../hooks/useQueries";

type SortField =
  | "id"
  | "name"
  | "arcticul"
  | "model"
  | "serialNumber"
  | "supplier"
  | "department"
  | "departDate"
  | "supplierWarranty"
  | "manufacturerWarranty"
  | "specialConditions"
  | "customerName"
  | "customerAddress";
type SortDirection = "asc" | "desc" | null;

export default function EquipmentPage() {
  const { data: equipment = [], isLoading } = useGetAllEquipment();
  const { data: contracts = [] } = useGetAllContracts();
  const { data: rawFilterOptions } = useGetFilterableFieldValues();
  const { data: isAdmin } = useIsCallerAdmin();
  const exportEquipment = useExportAllEquipment();

  // Normalize filter options to remove empty values, with safe default
  const filterOptions = useMemo(() => {
    return normalizeFilterOptions(
      rawFilterOptions || {
        departments: [],
        suppliers: [],
        contracts: [],
        warrantyStatuses: [],
      },
    );
  }, [rawFilterOptions]);

  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Advanced filters - using SENTINEL_ALL as default
  const [nameFilter, setNameFilter] = useState("");
  const [modelFilter, setModelFilter] = useState("");
  const [serialFilter, setSerialFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState(SENTINEL_ALL);
  const [departmentFilter, setDepartmentFilter] = useState(SENTINEL_ALL);
  const [contractFilter, setContractFilter] = useState(SENTINEL_ALL);
  const [warrantyStatusFilter, setWarrantyStatusFilter] =
    useState(SENTINEL_ALL);

  // Sorting state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(
    null,
  );
  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [extendingEquipment, setExtendingEquipment] =
    useState<Equipment | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  // Validate and reset filter selections when options change
  useEffect(() => {
    const availableSuppliers = [SENTINEL_ALL, ...filterOptions.suppliers];
    const availableDepartments = [SENTINEL_ALL, ...filterOptions.departments];
    const availableContracts = [
      SENTINEL_ALL,
      SENTINEL_NONE,
      ...filterOptions.contracts,
    ];
    const availableWarrantyStatuses = [SENTINEL_ALL, "active", "expired"];

    setSupplierFilter((prev) =>
      ensureValidSelection(prev, availableSuppliers, SENTINEL_ALL),
    );
    setDepartmentFilter((prev) =>
      ensureValidSelection(prev, availableDepartments, SENTINEL_ALL),
    );
    setContractFilter((prev) =>
      ensureValidSelection(prev, availableContracts, SENTINEL_ALL),
    );
    setWarrantyStatusFilter((prev) =>
      ensureValidSelection(prev, availableWarrantyStatuses, SENTINEL_ALL),
    );
  }, [filterOptions]);

  // Count active filters
  const activeFilterCount = [
    nameFilter,
    modelFilter,
    serialFilter,
    supplierFilter !== SENTINEL_ALL ? supplierFilter : "",
    departmentFilter !== SENTINEL_ALL ? departmentFilter : "",
    contractFilter !== SENTINEL_ALL ? contractFilter : "",
    warrantyStatusFilter !== SENTINEL_ALL ? warrantyStatusFilter : "",
  ].filter((f) => f).length;

  // Apply filters and sorting
  const filteredAndSortedEquipment = useMemo(() => {
    // First apply filters
    let result = equipment.filter((eq) => {
      // Search term filter
      const matchesSearch =
        !searchTerm ||
        String(eq.name || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        String(eq.model || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        String(eq.serialNumber || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      // Advanced filters
      const matchesName =
        !nameFilter ||
        String(eq.name || "")
          .toLowerCase()
          .includes(nameFilter.toLowerCase());
      const matchesModel =
        !modelFilter ||
        String(eq.model || "")
          .toLowerCase()
          .includes(modelFilter.toLowerCase());
      const matchesSerial =
        !serialFilter ||
        String(eq.serialNumber || "")
          .toLowerCase()
          .includes(serialFilter.toLowerCase());
      const matchesSupplier =
        supplierFilter === SENTINEL_ALL ||
        String(eq.supplier?.name || "") === supplierFilter;
      const matchesDepartment =
        departmentFilter === SENTINEL_ALL ||
        String(eq.location?.department || "") === departmentFilter;
      const matchesContract =
        contractFilter === SENTINEL_ALL ||
        (contractFilter === SENTINEL_NONE && !eq.contractId) ||
        String(eq.contractId || "") === contractFilter;

      const now = Date.now() * 1000000;
      const isWarrantyActive = Number(eq.warrantyEndDate) >= now;
      const matchesWarrantyStatus =
        warrantyStatusFilter === SENTINEL_ALL ||
        (warrantyStatusFilter === "active" && isWarrantyActive) ||
        (warrantyStatusFilter === "expired" && !isWarrantyActive);

      return (
        matchesSearch &&
        matchesName &&
        matchesModel &&
        matchesSerial &&
        matchesSupplier &&
        matchesDepartment &&
        matchesContract &&
        matchesWarrantyStatus
      );
    });

    // Then apply sorting
    if (sortField && sortDirection) {
      result = [...result].sort((a, b) => {
        let aValue: any;
        let bValue: any;

        switch (sortField) {
          case "id":
            aValue = String(a.id || "");
            bValue = String(b.id || "");
            break;
          case "name":
            aValue = String(a.name || "");
            bValue = String(b.name || "");
            break;
          case "arcticul":
            aValue = String(a.arcticul || "");
            bValue = String(b.arcticul || "");
            break;
          case "model":
            aValue = String(a.model || "");
            bValue = String(b.model || "");
            break;
          case "serialNumber":
            aValue = String(a.serialNumber || "");
            bValue = String(b.serialNumber || "");
            break;
          case "supplier":
            aValue = String(a.supplier?.name || "");
            bValue = String(b.supplier?.name || "");
            break;
          case "department":
            aValue = String(a.location?.department || "");
            bValue = String(b.location?.department || "");
            break;
          case "departDate":
            aValue = Number(a.departDate);
            bValue = Number(b.departDate);
            break;
          case "supplierWarranty":
            aValue = Number(a.supplierWarranty);
            bValue = Number(b.supplierWarranty);
            break;
          case "manufacturerWarranty":
            aValue = Number(a.manufacturerWarranty);
            bValue = Number(b.manufacturerWarranty);
            break;
          case "specialConditions":
            aValue = String(a.specialConditions || "");
            bValue = String(b.specialConditions || "");
            break;
          case "customerName":
            aValue = String(a.customerName || "");
            bValue = String(b.customerName || "");
            break;
          case "customerAddress":
            aValue = String(a.customerAddress || "");
            bValue = String(b.customerAddress || "");
            break;
          default:
            return 0;
        }

        // Handle text comparison - normalize to string first
        if (typeof aValue === "string" && typeof bValue === "string") {
          const comparison = aValue.localeCompare(bValue, "ru");
          return sortDirection === "asc" ? comparison : -comparison;
        }

        // Handle numeric comparison (including dates as bigint)
        if (typeof aValue === "number" && typeof bValue === "number") {
          return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
        }

        return 0;
      });
    }

    return result;
  }, [
    equipment,
    searchTerm,
    nameFilter,
    modelFilter,
    serialFilter,
    supplierFilter,
    departmentFilter,
    contractFilter,
    warrantyStatusFilter,
    sortField,
    sortDirection,
  ]);

  const handleAddClick = () => {
    setEditingEquipment(null);
    setDialogOpen(true);
  };

  const handleEditClick = (eq: Equipment) => {
    setEditingEquipment(eq);
    setDialogOpen(true);
  };

  const handleExtendClick = (eq: Equipment) => {
    setExtendingEquipment(eq);
    setExtendDialogOpen(true);
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setNameFilter("");
    setModelFilter("");
    setSerialFilter("");
    setSupplierFilter(SENTINEL_ALL);
    setDepartmentFilter(SENTINEL_ALL);
    setContractFilter(SENTINEL_ALL);
    setWarrantyStatusFilter(SENTINEL_ALL);
    setSortField(null);
    setSortDirection(null);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Cycle through: asc -> desc -> null
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else if (sortDirection === "desc") {
        setSortField(null);
        setSortDirection(null);
      }
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-3 w-3 opacity-50" />;
    }
    if (sortDirection === "asc") {
      return <ArrowUp className="ml-1 h-3 w-3 text-primary" />;
    }
    return <ArrowDown className="ml-1 h-3 w-3 text-primary" />;
  };

  const handleExport = async () => {
    try {
      const equipmentData = await exportEquipment.mutateAsync();

      const headers = [
        "ID",
        "Название",
        "Артикул модели по каталогу",
        "Модель",
        "Серийный номер",
        "Поставщик",
        "Отдел",
        "Дата отгрузки",
        "Срок гарантии Поставщика",
        "Срок гарантии Производителя",
        "Особые условия предоставления",
        "Наименование заказчика",
        "Адрес заказчика",
      ];
      const rows = equipmentData.map((e) => [
        e.id,
        e.name,
        e.arcticul || "",
        e.model,
        e.serialNumber,
        e.supplier.name,
        e.location.department,
        new Date(Number(e.departDate) / 1000000).toLocaleDateString("ru-RU"),
        new Date(Number(e.supplierWarranty) / 1000000).toLocaleDateString(
          "ru-RU",
        ),
        new Date(Number(e.manufacturerWarranty) / 1000000).toLocaleDateString(
          "ru-RU",
        ),
        e.specialConditions || "",
        e.customerName || "",
        e.customerAddress || "",
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
      ].join("\n");

      const dataBlob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(dataBlob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `equipment-export-${new Date().toISOString().split("T")[0]}.csv`;
      link.click();

      URL.revokeObjectURL(url);
      toast.success("Данные экспортированы");
    } catch (error: any) {
      toast.error("Ошибка при экспорте");
      console.error(error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Оборудование</h1>
          <p className="text-muted-foreground">
            Управление учетом оборудования
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => setImportDialogOpen(true)}
                  disabled={!isAdmin}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Импорт
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Импортировать из файла</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={handleExport}
                  disabled={exportEquipment.isPending}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Экспорт
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Экспортировать данные</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={handleAddClick}
                className="bg-gradient-to-r from-blue-600 to-indigo-600"
              >
                <Plus className="mr-2 h-4 w-4" />
                Добавить оборудование
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingEquipment
                    ? "Редактировать оборудование"
                    : "Добавить оборудование"}
                </DialogTitle>
              </DialogHeader>
              <EquipmentForm
                equipment={editingEquipment}
                onClose={() => setDialogOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Поиск по названию, модели или серийному номеру..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button
                variant={showFilters ? "default" : "outline"}
                onClick={() => setShowFilters((prev) => !prev)}
                className="shrink-0"
              >
                <Filter className="mr-2 h-4 w-4" />
                Фильтры
                {activeFilterCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-2 bg-primary/20 text-primary"
                  >
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
              {(activeFilterCount > 0 || sortField) && (
                <Button
                  variant="outline"
                  onClick={handleClearFilters}
                  className="shrink-0 border-destructive/50 text-destructive hover:bg-destructive/10"
                >
                  <X className="mr-2 h-4 w-4" />
                  Очистить все фильтры
                </Button>
              )}
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg border-2 border-muted">
                <div className="space-y-2">
                  <Label
                    htmlFor="nameFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Название{" "}
                    <span className="text-muted-foreground">(Name)</span>
                  </Label>
                  <Input
                    id="nameFilter"
                    placeholder="Фильтр по названию..."
                    value={nameFilter}
                    onChange={(e) => setNameFilter(e.target.value)}
                    className={cn(
                      "h-9",
                      nameFilter && "border-primary ring-1 ring-primary",
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="modelFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Модель{" "}
                    <span className="text-muted-foreground">(Model)</span>
                  </Label>
                  <Input
                    id="modelFilter"
                    placeholder="Фильтр по модели..."
                    value={modelFilter}
                    onChange={(e) => setModelFilter(e.target.value)}
                    className={cn(
                      "h-9",
                      modelFilter && "border-primary ring-1 ring-primary",
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="serialFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Серийный номер{" "}
                    <span className="text-muted-foreground">(Serial)</span>
                  </Label>
                  <Input
                    id="serialFilter"
                    placeholder="Фильтр по серийному номеру..."
                    value={serialFilter}
                    onChange={(e) => setSerialFilter(e.target.value)}
                    className={cn(
                      "h-9",
                      serialFilter && "border-primary ring-1 ring-primary",
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="supplierFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Поставщик{" "}
                    <span className="text-muted-foreground">(Supplier)</span>
                  </Label>
                  <Select
                    value={supplierFilter}
                    onValueChange={setSupplierFilter}
                  >
                    <SelectTrigger
                      id="supplierFilter"
                      className={cn(
                        "h-9",
                        supplierFilter !== SENTINEL_ALL &&
                          "border-primary ring-1 ring-primary",
                      )}
                    >
                      <SelectValue placeholder="Все поставщики" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SENTINEL_ALL}>
                        Все поставщики
                      </SelectItem>
                      {filterOptions.suppliers.length > 0 ? (
                        filterOptions.suppliers.map((supplier) => (
                          <SelectItem key={supplier} value={supplier}>
                            {supplier}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="__no_suppliers__" disabled>
                          Нет данных
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="departmentFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Отдел{" "}
                    <span className="text-muted-foreground">(Department)</span>
                  </Label>
                  <Select
                    value={departmentFilter}
                    onValueChange={setDepartmentFilter}
                  >
                    <SelectTrigger
                      id="departmentFilter"
                      className={cn(
                        "h-9",
                        departmentFilter !== SENTINEL_ALL &&
                          "border-primary ring-1 ring-primary",
                      )}
                    >
                      <SelectValue placeholder="Все отделы" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SENTINEL_ALL}>Все отделы</SelectItem>
                      {filterOptions.departments.length > 0 ? (
                        filterOptions.departments.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="__no_departments__" disabled>
                          Нет данных
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="contractFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Договор{" "}
                    <span className="text-muted-foreground">(Contract)</span>
                  </Label>
                  <Select
                    value={contractFilter}
                    onValueChange={setContractFilter}
                  >
                    <SelectTrigger
                      id="contractFilter"
                      className={cn(
                        "h-9",
                        contractFilter !== SENTINEL_ALL &&
                          "border-primary ring-1 ring-primary",
                      )}
                    >
                      <SelectValue placeholder="Все договоры" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SENTINEL_ALL}>Все договоры</SelectItem>
                      <SelectItem value={SENTINEL_NONE}>
                        Без договора
                      </SelectItem>
                      {contracts.length > 0 ? (
                        contracts.map((contract) => (
                          <SelectItem
                            key={contract.contractId}
                            value={contract.contractId}
                          >
                            {contract.contractName}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="__no_contracts__" disabled>
                          Нет данных
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="warrantyStatusFilter"
                    className="text-xs font-medium flex items-center gap-1"
                  >
                    <span className="text-primary">●</span>
                    Статус гарантии{" "}
                    <span className="text-muted-foreground">
                      (Warranty Status)
                    </span>
                  </Label>
                  <Select
                    value={warrantyStatusFilter}
                    onValueChange={setWarrantyStatusFilter}
                  >
                    <SelectTrigger
                      id="warrantyStatusFilter"
                      className={cn(
                        "h-9",
                        warrantyStatusFilter !== SENTINEL_ALL &&
                          "border-primary ring-1 ring-primary",
                      )}
                    >
                      <SelectValue placeholder="Все статусы" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SENTINEL_ALL}>Все статусы</SelectItem>
                      <SelectItem value="active">Активная</SelectItem>
                      <SelectItem value="expired">Истекшая</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Загрузка...
            </div>
          ) : filteredAndSortedEquipment.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Оборудование не найдено</p>
              {activeFilterCount > 0 && (
                <Button
                  variant="link"
                  onClick={handleClearFilters}
                  className="mt-2"
                >
                  Очистить фильтры
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  Найдено записей: {filteredAndSortedEquipment.length} из{" "}
                  {equipment.length}
                </span>
                {sortField && (
                  <span className="text-primary">
                    Сортировка: {sortField} (
                    {sortDirection === "asc" ? "по возрастанию" : "по убыванию"}
                    )
                  </span>
                )}
              </div>
              <ScrollArea className="h-[600px] w-full">
                <div className="min-w-max">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("id")}
                        >
                          <div className="flex items-center">
                            ID
                            {getSortIcon("id")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("name")}
                        >
                          <div className="flex items-center">
                            Название
                            {getSortIcon("name")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("arcticul")}
                        >
                          <div className="flex items-center">
                            Артикул модели по каталогу
                            {getSortIcon("arcticul")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("model")}
                        >
                          <div className="flex items-center">
                            Модель
                            {getSortIcon("model")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("serialNumber")}
                        >
                          <div className="flex items-center">
                            Серийный номер
                            {getSortIcon("serialNumber")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("supplier")}
                        >
                          <div className="flex items-center">
                            Поставщик
                            {getSortIcon("supplier")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("department")}
                        >
                          <div className="flex items-center">
                            Отдел
                            {getSortIcon("department")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("departDate")}
                        >
                          <div className="flex items-center">
                            Дата отгрузки
                            {getSortIcon("departDate")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("supplierWarranty")}
                        >
                          <div className="flex items-center">
                            Срок гарантии Поставщика
                            {getSortIcon("supplierWarranty")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("manufacturerWarranty")}
                        >
                          <div className="flex items-center">
                            Срок гарантии Производителя
                            {getSortIcon("manufacturerWarranty")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("specialConditions")}
                        >
                          <div className="flex items-center">
                            Особые условия предоставления
                            {getSortIcon("specialConditions")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("customerName")}
                        >
                          <div className="flex items-center">
                            Наименование заказчика
                            {getSortIcon("customerName")}
                          </div>
                        </TableHead>
                        <TableHead
                          className="text-xs font-semibold whitespace-nowrap px-3 py-2 cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => handleSort("customerAddress")}
                        >
                          <div className="flex items-center">
                            Адрес заказчика
                            {getSortIcon("customerAddress")}
                          </div>
                        </TableHead>
                        <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2 text-right">
                          Действия
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAndSortedEquipment.map((eq) => {
                        const departDate = new Date(
                          Number(eq.departDate) / 1000000,
                        );
                        const supplierWarranty = new Date(
                          Number(eq.supplierWarranty) / 1000000,
                        );
                        const manufacturerWarranty = new Date(
                          Number(eq.manufacturerWarranty) / 1000000,
                        );

                        return (
                          <TableRow key={eq.id} className="hover:bg-muted/30">
                            <TableCell className="text-xs px-3 py-2">
                              {eq.id}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2 font-medium">
                              {eq.name || "-"}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.arcticul || "-"}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.model}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.serialNumber}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.supplier.name}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.location.department}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {departDate.toLocaleDateString("ru-RU")}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {supplierWarranty.toLocaleDateString("ru-RU")}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {manufacturerWarranty.toLocaleDateString("ru-RU")}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.specialConditions || "-"}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.customerName || "-"}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {eq.customerAddress || "-"}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2 text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleExtendClick(eq)}
                                  title="Продлить гарантию"
                                >
                                  <Clock className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditClick(eq)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <DeleteEquipmentButton equipmentId={eq.id} />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={extendDialogOpen} onOpenChange={setExtendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Продлить гарантию</DialogTitle>
          </DialogHeader>
          {extendingEquipment && (
            <ExtendWarrantyForm
              equipment={extendingEquipment}
              onClose={() => setExtendDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Импорт оборудования</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Для импорта оборудования используйте раздел "Интеграции" с
              расширенными возможностями AI-анализа и валидации данных.
            </p>
            <Button
              onClick={() => {
                setImportDialogOpen(false);
                window.location.href = "/#/integrations";
              }}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              Перейти к интеграциям
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EquipmentForm({
  equipment,
  onClose,
}: { equipment: Equipment | null; onClose: () => void }) {
  const { identity } = useInternetIdentity();
  const addEquipment = useAddEquipment();
  const updateEquipment = useUpdateEquipment();
  const createContractFromNumber = useCreateContractFromNumber();
  const { data: contracts = [], isLoading: contractsLoading } =
    useGetAllContracts();

  const [purchaseDate, setPurchaseDate] = useState<Date | undefined>(
    equipment ? new Date(Number(equipment.purchaseDate) / 1000000) : new Date(),
  );
  const [warrantyStartDate, setWarrantyStartDate] = useState<Date | undefined>(
    equipment
      ? new Date(Number(equipment.warrantyStartDate) / 1000000)
      : new Date(),
  );

  const [contractInputMode, setContractInputMode] = useState<
    "select" | "manual"
  >(
    equipment?.contractId &&
      contracts.some((c) => c.contractId === equipment.contractId)
      ? "select"
      : "manual",
  );
  const [manualContractNumber, setManualContractNumber] = useState(
    equipment?.contractId &&
      !contracts.some((c) => c.contractId === equipment.contractId)
      ? equipment.contractId
      : "",
  );

  const [formData, setFormData] = useState({
    name: equipment?.name || "",
    model: equipment?.model || "",
    serialNumber: equipment?.serialNumber || "",
    warrantyPeriodMonths: equipment
      ? Number(equipment.warrantyPeriodMonths)
      : 12,
    contractId:
      equipment?.contractId &&
      contracts.some((c) => c.contractId === equipment.contractId)
        ? equipment.contractId
        : SENTINEL_NONE,
    supplierName: equipment?.supplier.name || "",
    supplierContact: equipment?.supplier.contactPerson || "",
    supplierPhone: equipment?.supplier.phone || "",
    supplierEmail: equipment?.supplier.email || "",
    supplierAddress: equipment?.supplier.address || "",
    department: equipment?.location.department || "",
    building: equipment?.location.building || "",
    responsiblePerson: equipment?.location.responsiblePerson || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identity) {
      toast.error("Необходима авторизация");
      return;
    }

    if (!purchaseDate || !warrantyStartDate) {
      toast.error("Укажите даты покупки и начала гарантии");
      return;
    }

    // Determine final contract ID
    let finalContractId = "";
    if (contractInputMode === "manual") {
      if (!manualContractNumber.trim()) {
        toast.error("Укажите номер договора");
        return;
      }
      finalContractId = manualContractNumber.trim();

      // Create contract if it doesn't exist
      try {
        await createContractFromNumber.mutateAsync(finalContractId);
      } catch (error) {
        console.error("Error creating contract:", error);
        // Continue anyway - contract might already exist
      }
    } else {
      if (!formData.contractId || formData.contractId === SENTINEL_NONE) {
        toast.error("Договор обязателен для заполнения");
        return;
      }
      finalContractId = formData.contractId;
    }

    if (!finalContractId) {
      toast.error("Договор обязателен для заполнения");
      return;
    }

    const purchaseDateNanos = BigInt(purchaseDate.getTime() * 1000000);
    const warrantyStartDateNanos = BigInt(
      warrantyStartDate.getTime() * 1000000,
    );
    const warrantyEndDate = BigInt(
      (warrantyStartDate.getTime() +
        formData.warrantyPeriodMonths * 30 * 24 * 60 * 60 * 1000) *
        1000000,
    );

    const now = BigInt(Date.now() * 1000000);

    const equipmentData: Equipment = {
      id:
        equipment?.id ||
        `eq-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: formData.name,
      model: formData.model,
      serialNumber: formData.serialNumber,
      purchaseDate: purchaseDateNanos,
      warrantyStartDate: warrantyStartDateNanos,
      warrantyPeriodMonths: BigInt(formData.warrantyPeriodMonths),
      warrantyEndDate,
      contractId: finalContractId,
      supplier: {
        name: formData.supplierName,
        contactPerson: formData.supplierContact,
        phone: formData.supplierPhone,
        email: formData.supplierEmail,
        address: formData.supplierAddress,
      },
      location: {
        department: formData.department,
        building: formData.building,
        responsiblePerson: formData.responsiblePerson,
      },
      documents: equipment?.documents || [],
      serviceHistory: equipment?.serviceHistory || [],
      createdBy: equipment?.createdBy || identity.getPrincipal(),
      createdAt: equipment?.createdAt || now,
      modifiedAt: now,
      arcticul: equipment?.arcticul || "",
      departDate: equipment?.departDate || now,
      supplierWarranty: equipment?.supplierWarranty || now,
      manufacturerWarranty: equipment?.manufacturerWarranty || now,
      specialConditions: equipment?.specialConditions || "",
      customerName: equipment?.customerName || "",
      customerAddress: equipment?.customerAddress || "",
    };

    try {
      if (equipment) {
        await updateEquipment.mutateAsync(equipmentData);
        toast.success("Оборудование обновлено");
      } else {
        await addEquipment.mutateAsync(equipmentData);
        toast.success("Оборудование добавлено");
      }
      onClose();
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      if (
        errorMessage.includes(
          "Оборудование с таким серийным номером уже существует",
        )
      ) {
        toast.error("Оборудование с таким серийным номером уже существует");
      } else {
        toast.error("Ошибка при сохранении");
      }
      console.error(error);
    }
  };

  // Defensive check: only render Select when contracts are loaded and not empty
  const canRenderContractSelect = !contractsLoading && contracts.length > 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Название *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="model">Модель *</Label>
          <Input
            id="model"
            value={formData.model}
            onChange={(e) =>
              setFormData({ ...formData, model: e.target.value })
            }
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="serialNumber">Серийный номер *</Label>
        <Input
          id="serialNumber"
          value={formData.serialNumber}
          onChange={(e) =>
            setFormData({ ...formData, serialNumber: e.target.value })
          }
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contractMode">Договор *</Label>
        <div className="flex gap-2 mb-2">
          <Button
            type="button"
            variant={contractInputMode === "select" ? "default" : "outline"}
            size="sm"
            onClick={() => setContractInputMode("select")}
            className="flex-1"
            disabled={!canRenderContractSelect}
          >
            Выбрать существующий
          </Button>
          <Button
            type="button"
            variant={contractInputMode === "manual" ? "default" : "outline"}
            size="sm"
            onClick={() => setContractInputMode("manual")}
            className="flex-1"
          >
            Ввести новый
          </Button>
        </div>

        {contractInputMode === "select" ? (
          canRenderContractSelect ? (
            <Select
              value={formData.contractId}
              onValueChange={(value) => {
                if (value !== SENTINEL_NONE) {
                  setFormData({ ...formData, contractId: value });
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Выберите договор" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL_NONE}>Выберите договор</SelectItem>
                {contracts.map((contract) => (
                  <SelectItem
                    key={contract.contractId}
                    value={contract.contractId}
                  >
                    {contract.contractName} ({contract.contractId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="p-3 border rounded-md bg-muted text-sm text-muted-foreground">
              {contractsLoading
                ? "Загрузка договоров..."
                : "Нет доступных договоров. Используйте ручной ввод."}
            </div>
          )
        ) : (
          <Input
            id="manualContract"
            placeholder="Введите номер договора"
            value={manualContractNumber}
            onChange={(e) => setManualContractNumber(e.target.value)}
            required
          />
        )}
        <p className="text-xs text-muted-foreground">
          {contractInputMode === "manual"
            ? "Новый договор будет создан автоматически"
            : "Выберите существующий договор из списка"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Дата покупки *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !purchaseDate && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {purchaseDate
                  ? format(purchaseDate, "PPP", { locale: ru })
                  : "Выберите дату"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={purchaseDate}
                onSelect={setPurchaseDate}
                initialFocus
                locale={ru}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label>Дата начала гарантии *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !warrantyStartDate && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {warrantyStartDate
                  ? format(warrantyStartDate, "PPP", { locale: ru })
                  : "Выберите дату"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={warrantyStartDate}
                onSelect={setWarrantyStartDate}
                initialFocus
                locale={ru}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="warrantyPeriod">Срок гарантии (месяцев) *</Label>
        <Input
          id="warrantyPeriod"
          type="number"
          min="1"
          value={formData.warrantyPeriodMonths}
          onChange={(e) =>
            setFormData({
              ...formData,
              warrantyPeriodMonths: Number.parseInt(e.target.value),
            })
          }
          required
        />
        {warrantyStartDate && formData.warrantyPeriodMonths > 0 && (
          <p className="text-sm text-muted-foreground">
            Гарантия истекает:{" "}
            {format(
              new Date(
                warrantyStartDate.getTime() +
                  formData.warrantyPeriodMonths * 30 * 24 * 60 * 60 * 1000,
              ),
              "PPP",
              { locale: ru },
            )}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label className="text-base font-semibold">
          Информация о поставщике
        </Label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="supplierName">Название поставщика *</Label>
          <Input
            id="supplierName"
            value={formData.supplierName}
            onChange={(e) =>
              setFormData({ ...formData, supplierName: e.target.value })
            }
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="supplierContact">Контактное лицо</Label>
          <Input
            id="supplierContact"
            value={formData.supplierContact}
            onChange={(e) =>
              setFormData({ ...formData, supplierContact: e.target.value })
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="supplierPhone">Телефон</Label>
          <Input
            id="supplierPhone"
            value={formData.supplierPhone}
            onChange={(e) =>
              setFormData({ ...formData, supplierPhone: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="supplierEmail">Email</Label>
          <Input
            id="supplierEmail"
            type="email"
            value={formData.supplierEmail}
            onChange={(e) =>
              setFormData({ ...formData, supplierEmail: e.target.value })
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="supplierAddress">Адрес</Label>
        <Input
          id="supplierAddress"
          value={formData.supplierAddress}
          onChange={(e) =>
            setFormData({ ...formData, supplierAddress: e.target.value })
          }
        />
      </div>

      <div className="space-y-2">
        <Label className="text-base font-semibold">Местоположение</Label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="department">Отдел</Label>
          <Input
            id="department"
            value={formData.department}
            onChange={(e) =>
              setFormData({ ...formData, department: e.target.value })
            }
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="building">Здание</Label>
          <Input
            id="building"
            value={formData.building}
            onChange={(e) =>
              setFormData({ ...formData, building: e.target.value })
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="responsiblePerson">Ответственное лицо</Label>
        <Input
          id="responsiblePerson"
          value={formData.responsiblePerson}
          onChange={(e) =>
            setFormData({ ...formData, responsiblePerson: e.target.value })
          }
        />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Отмена
        </Button>
        <Button
          type="submit"
          disabled={
            addEquipment.isPending ||
            updateEquipment.isPending ||
            createContractFromNumber.isPending
          }
          className="bg-gradient-to-r from-blue-600 to-indigo-600"
        >
          {addEquipment.isPending ||
          updateEquipment.isPending ||
          createContractFromNumber.isPending
            ? "Сохранение..."
            : "Сохранить"}
        </Button>
      </div>
    </form>
  );
}

function ExtendWarrantyForm({
  equipment,
  onClose,
}: { equipment: Equipment; onClose: () => void }) {
  const extendWarranty = useExtendEquipmentWarranty();
  const [extensionMonths, setExtensionMonths] = useState<number>(12);

  const currentWarrantyEnd = new Date(
    Number(equipment.warrantyEndDate) / 1000000,
  );
  const newWarrantyEnd = new Date(
    currentWarrantyEnd.getTime() + extensionMonths * 30 * 24 * 60 * 60 * 1000,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (extensionMonths <= 0) {
      toast.error("Укажите количество месяцев для продления");
      return;
    }

    try {
      await extendWarranty.mutateAsync({ id: equipment.id, extensionMonths });
      toast.success("Гарантия успешно продлена");
      onClose();
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      toast.error(`Ошибка при продлении гарантии: ${errorMessage}`);
      console.error(error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          <strong>Оборудование:</strong> {equipment.name} ({equipment.model})
        </p>
        <p className="text-sm text-muted-foreground">
          <strong>Текущая дата окончания гарантии:</strong>{" "}
          {currentWarrantyEnd.toLocaleDateString("ru-RU")}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="extensionMonths">Продлить на (месяцев) *</Label>
        <Input
          id="extensionMonths"
          type="number"
          min="1"
          value={extensionMonths}
          onChange={(e) =>
            setExtensionMonths(Number.parseInt(e.target.value) || 0)
          }
          required
        />
      </div>

      {extensionMonths > 0 && (
        <div className="p-3 bg-muted rounded-md">
          <p className="text-sm font-medium">
            Новая дата окончания гарантии:{" "}
            {newWarrantyEnd.toLocaleDateString("ru-RU")}
          </p>
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Отмена
        </Button>
        <Button
          type="submit"
          disabled={extendWarranty.isPending}
          className="bg-gradient-to-r from-blue-600 to-indigo-600"
        >
          {extendWarranty.isPending ? "Продление..." : "Продлить гарантию"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeleteEquipmentButton({ equipmentId }: { equipmentId: string }) {
  const deleteEquipment = useDeleteEquipment();

  const handleDelete = async () => {
    if (!confirm("Вы уверены, что хотите удалить это оборудование?")) {
      return;
    }

    try {
      await deleteEquipment.mutateAsync(equipmentId);
      toast.success("Оборудование удалено");
    } catch (error) {
      toast.error("Ошибка при удалении");
      console.error(error);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDelete}
      disabled={deleteEquipment.isPending}
    >
      <Trash2 className="h-4 w-4 text-destructive" />
    </Button>
  );
}
