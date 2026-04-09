import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { uiDiagnostics } from "@/lib/uiDiagnostics";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Edit3,
  Eye,
  FileJson,
  FileSpreadsheet,
  Key,
  Layers,
  Link as LinkIcon,
  Play,
  RefreshCw,
  Settings,
  Sparkles,
  TrendingUp,
  Upload,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  EquipmentImportRecord,
  ImportError,
  IntegrationConfig,
} from "../backend";
import {
  useAddIntegrationLog,
  useBatchSaveEquipmentWithContracts,
  useExportAllEquipment,
  useGetAllEquipment,
  useGetIntegrationConfig,
  useGetIntegrationLogs,
  useIsCallerAdmin,
  useMakeHttpGetOutcall,
  useSetIntegrationConfig,
} from "../hooks/useQueries";

const BATCH_SIZE = 500;

type ColumnMapping = {
  field: string;
  columnIndex: number;
  columnName: string;
  confidence: "high" | "medium" | "low";
  sampleValues: string[];
  // Stable identifier for React keys
  id: string;
};

type FieldPreview = {
  headers: string[];
  // Stable header identifiers for React keys
  headerIds: string[];
  mappings: ColumnMapping[];
  sampleRows: string[][];
  totalRows: number;
};

type ValidationResult = {
  row: number;
  field: string;
  value: string;
  error: string;
};

type ImportState = {
  isProcessing: boolean;
  progress: number;
  status: string;
  processedRecords: number;
  totalRecords: number;
  currentBatch: number;
  totalBatches: number;
  processingSpeed: number;
  estimatedTimeRemaining: number;
  skippedCount: number;
  startTime: number;
};

// Single dialog mode - only one dialog can be open at a time
type DialogMode = "none" | "import" | "preview" | "results";

export default function IntegrationsPage() {
  const { data: isAdmin } = useIsCallerAdmin();
  const { data: config } = useGetIntegrationConfig();
  const { data: logs = [] } = useGetIntegrationLogs();
  const setConfig = useSetIntegrationConfig();
  const addLog = useAddIntegrationLog();
  const exportEquipment = useExportAllEquipment();
  const makeGetOutcall = useMakeHttpGetOutcall();
  const batchSaveEquipment = useBatchSaveEquipmentWithContracts();
  const { refetch: refetchEquipment, data: allEquipment = [] } =
    useGetAllEquipment();

  const [apiToken, setApiToken] = useState("");
  const [endpointUrl, setEndpointUrl] = useState("");
  const [syncSchedule, setSyncSchedule] = useState("");
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Single dialog mode state - only one dialog can be open at a time
  const [dialogMode, setDialogMode] = useState<DialogMode>("none");

  const [importState, setImportState] = useState<ImportState>({
    isProcessing: false,
    progress: 0,
    status: "",
    processedRecords: 0,
    totalRecords: 0,
    currentBatch: 0,
    totalBatches: 0,
    processingSpeed: 0,
    estimatedTimeRemaining: 0,
    skippedCount: 0,
    startTime: 0,
  });

  const [importResults, setImportResults] = useState<{
    totalRows: number;
    successCount: number;
    failureCount: number;
    duplicateCount: number;
    skippedCount: number;
    errors: ImportError[];
    validationErrors: ValidationResult[];
    processingTime: number;
    averageSpeed: number;
    mappingAccuracy: number;
  } | null>(null);

  const [fieldPreview, setFieldPreview] = useState<FieldPreview | null>(null);
  const [editingMapping, setEditingMapping] = useState<Record<string, number>>(
    {},
  );
  const [parsedData, setParsedData] = useState<string[][] | null>(null);
  const [isMappingConfirmed, setIsMappingConfirmed] = useState(false);

  // Update UI diagnostics whenever dialog mode or import state changes
  useEffect(() => {
    uiDiagnostics.updateContext({
      page: "Integrations",
      route: "/#/integrations",
      importStep:
        dialogMode === "none"
          ? "idle"
          : dialogMode === "import"
            ? "importPicker"
            : dialogMode === "preview"
              ? "preview"
              : dialogMode === "results"
                ? "results"
                : "idle",
      hasFile: !!excelFile,
      isProcessing: importState.isProcessing,
    });
  }, [dialogMode, excelFile, importState.isProcessing]);

  useEffect(() => {
    if (config) {
      setApiToken(config.apiToken);
      setEndpointUrl(config.endpointUrl);
      setSyncSchedule(config.syncSchedule);
    }
  }, [config]);

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Доступ запрещен
            </CardTitle>
            <CardDescription>
              Только администраторы могут управлять интеграциями
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleSaveConfig = async () => {
    try {
      const newConfig: IntegrationConfig = {
        apiToken,
        endpointUrl,
        syncSchedule,
        lastSync: config?.lastSync,
        nextSync: config?.nextSync,
        status: "configured",
      };
      await setConfig.mutateAsync(newConfig);
      toast.success("Конфигурация сохранена");
    } catch (error) {
      toast.error("Ошибка при сохранении конфигурации");
      console.error(error);
    }
  };

  const handleManualSync = async () => {
    if (!endpointUrl) {
      toast.error("Укажите URL внешней системы");
      return;
    }

    setIsSyncing(true);
    try {
      await makeGetOutcall.mutateAsync(endpointUrl);

      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "Ручная синхронизация",
        status: "success",
        details: `Получен ответ от ${endpointUrl}`,
      });

      const updatedConfig: IntegrationConfig = {
        apiToken,
        endpointUrl,
        syncSchedule,
        lastSync: BigInt(Date.now() * 1000000),
        nextSync: config?.nextSync,
        status: "success",
      };
      await setConfig.mutateAsync(updatedConfig);

      toast.success("Синхронизация выполнена успешно");
    } catch (error: any) {
      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "Ошибка синхронизации",
        status: "error",
        details: error.message || "Неизвестная ошибка",
      });
      toast.error("Ошибка при синхронизации");
      console.error(error);
    } finally {
      setIsSyncing(false);
    }
  };

  const normalizeHeader = (header: string): string => {
    return header
      .trim()
      .toLowerCase()
      .replace(/[#№\s]+/g, "")
      .replace(/[^\w\u0400-\u04FF]/g, "");
  };

  const detectColumnMapping = (headers: string[]): Record<string, number> => {
    const mapping: Record<string, number> = {};

    const patterns: Record<string, RegExp[]> = {
      name: [/^(название|name|наименование)$/i, /название|name|наименование/i],
      model: [/^(модель|model)$/i, /модель|model/i],
      arcticul: [
        /^(артикул|articul|артикулмодели|catalogmodel)$/i,
        /артикул|articul/i,
      ],
      serialNumber: [/^(серийный|serial|sn|s\/n|номер)$/i, /серийн|serial|sn/i],
      purchaseDate: [
        /^(дата.*покупки|purchase.*date|дата.*приобретения|покупка)$/i,
        /покупк|purchase/i,
      ],
      warrantyStartDate: [
        /^(дата.*гарантии|warranty.*start|начало.*гарантии|гарантия.*с)$/i,
        /гарантии|warranty.*start|начало.*гарант/i,
      ],
      departDate: [
        /^(дата.*отгрузки|depart.*date|shipment.*date|отгрузка)$/i,
        /отгрузк|depart|shipment/i,
      ],
      supplierWarranty: [
        /^(гарантия.*поставщика|supplier.*warranty|срок.*гарантии.*поставщика)$/i,
        /гарантия.*поставщик|supplier.*warranty/i,
      ],
      manufacturerWarranty: [
        /^(гарантия.*производителя|manufacturer.*warranty|срок.*гарантии.*производителя)$/i,
        /гарантия.*производител|manufacturer.*warranty/i,
      ],
      specialConditions: [
        /^(особые.*условия|special.*conditions|условия.*предоставления)$/i,
        /особые.*услов|special.*condition/i,
      ],
      contractNumber: [
        /^(договор|contract|номер.*договора|контракт)$/i,
        /договор|contract/i,
      ],
      supplier: [
        /^(поставщик|supplier|vendor|производитель)$/i,
        /поставщик|supplier|vendor/i,
      ],
      customerName: [
        /^(наименование.*заказчика|customer.*name|заказчик|клиент)$/i,
        /наименование.*заказчик|customer.*name|заказчик/i,
      ],
      customerAddress: [
        /^(адрес.*заказчика|customer.*address|адрес.*клиента)$/i,
        /адрес.*заказчик|customer.*address/i,
      ],
      location: [
        /^(местоположение|location|отдел|department|место)$/i,
        /местоположен|location|отдел|department/i,
      ],
    };

    headers.forEach((header, index) => {
      const normalizedHeader = normalizeHeader(header);

      for (const [field, patternList] of Object.entries(patterns)) {
        if (mapping[field] !== undefined) continue;

        for (const pattern of patternList) {
          if (pattern.test(header) || pattern.test(normalizedHeader)) {
            mapping[field] = index;
            break;
          }
        }
      }
    });

    return mapping;
  };

  const getConfidenceLevel = (
    header: string,
    field: string,
  ): "high" | "medium" | "low" => {
    const normalizedHeader = normalizeHeader(header);

    const highConfidencePatterns: Record<string, RegExp> = {
      name: /^(название|name|наименование)$/i,
      model: /^(модель|model)$/i,
      arcticul: /^(артикул|articul)$/i,
      serialNumber: /^(серийный|serial|sn)$/i,
      purchaseDate: /^(датапокупки|purchasedate)$/i,
      warrantyStartDate: /^(датагарантии|warrantystart)$/i,
      departDate: /^(датаотгрузки|departdate)$/i,
      supplierWarranty: /^(гарантияпоставщика|supplierwarranty)$/i,
      manufacturerWarranty: /^(гарантияпроизводителя|manufacturerwarranty)$/i,
      specialConditions: /^(особыеусловия|specialconditions)$/i,
      contractNumber: /^(договор|contract)$/i,
      supplier: /^(поставщик|supplier)$/i,
      customerName: /^(наименованиезаказчика|customername)$/i,
      customerAddress: /^(адресзаказчика|customeraddress)$/i,
      location: /^(местоположение|location|отдел)$/i,
    };

    if (highConfidencePatterns[field]?.test(normalizedHeader)) {
      return "high";
    }

    const mediumConfidencePatterns: Record<string, RegExp> = {
      name: /название|name|наименование/i,
      model: /модель|model/i,
      arcticul: /артикул|articul/i,
      serialNumber: /серийн|serial/i,
      purchaseDate: /покупк|purchase/i,
      warrantyStartDate: /гарант|warranty/i,
      departDate: /отгрузк|depart/i,
      supplierWarranty: /гарантия.*поставщик|supplier.*warranty/i,
      manufacturerWarranty: /гарантия.*производител|manufacturer.*warranty/i,
      specialConditions: /особые.*услов|special.*condition/i,
      contractNumber: /договор|contract/i,
      supplier: /поставщик|supplier/i,
      customerName: /заказчик|customer/i,
      customerAddress: /адрес.*заказчик|customer.*address/i,
      location: /местоположен|location|отдел/i,
    };

    if (mediumConfidencePatterns[field]?.test(normalizedHeader)) {
      return "medium";
    }

    return "low";
  };

  const normalizeText = (text: string): string => {
    const normalized = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    return normalized.replace(/\u200B|\u200C|\u200D|\uFEFF/g, "").trim();
  };

  const hasInvalidUTF8 = (text: string): boolean => {
    return text.includes("\uFFFD") || /[\x80-\xFF]{2,}/.test(text);
  };

  const detectAndDecodeText = (arrayBuffer: ArrayBuffer): string => {
    const uint8Array = new Uint8Array(arrayBuffer);

    try {
      const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
      const utf8Text = utf8Decoder.decode(uint8Array);

      if (!hasInvalidUTF8(utf8Text)) {
        console.log("Detected encoding: UTF-8");
        return normalizeText(utf8Text);
      }
    } catch (_e) {
      // UTF-8 decoding failed
    }

    try {
      const win1251Decoder = new TextDecoder("windows-1251");
      const win1251Text = win1251Decoder.decode(uint8Array);

      const cyrillicCount = (win1251Text.match(/[А-Яа-яЁё]/g) || []).length;
      const totalChars = win1251Text.replace(/\s/g, "").length;

      if (cyrillicCount > totalChars * 0.3) {
        console.log("Detected encoding: Windows-1251");
        return normalizeText(win1251Text);
      }
    } catch (e) {
      console.error("Windows-1251 decoding failed:", e);
    }

    try {
      const cp1252Decoder = new TextDecoder("windows-1252");
      const cp1252Text = cp1252Decoder.decode(uint8Array);
      console.log("Detected encoding: CP1252 (fallback)");
      return normalizeText(cp1252Text);
    } catch (e) {
      console.error("CP1252 decoding failed:", e);
    }

    const fallbackDecoder = new TextDecoder("utf-8");
    const fallbackText = fallbackDecoder.decode(uint8Array);
    console.log("Using UTF-8 with replacement characters (fallback)");
    return normalizeText(fallbackText);
  };

  const detectDelimiter = (text: string): string => {
    const lines = text.split(/\r?\n/).slice(0, 5);
    const delimiters = [";", ",", "\t"];
    const counts: Record<string, number> = {};

    for (const delimiter of delimiters) {
      let count = 0;
      for (const line of lines) {
        if (line.trim()) {
          count += line.split(delimiter).length - 1;
        }
      }
      counts[delimiter] = count;
    }

    let maxCount = 0;
    let detectedDelimiter = ",";
    for (const [delimiter, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        detectedDelimiter = delimiter;
      }
    }

    console.log(
      "Detected delimiter:",
      detectedDelimiter === "\t" ? "TAB" : detectedDelimiter,
    );
    return detectedDelimiter;
  };

  const parseCSV = (text: string): string[][] => {
    const delimiter = detectDelimiter(text);

    const lines = text.split(/\r?\n/);
    const result: string[][] = [];

    for (const line of lines) {
      if (!line.trim()) continue;

      const row: string[] = [];
      let current = "";
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === delimiter && !inQuotes) {
          row.push(normalizeText(current));
          current = "";
        } else {
          current += char;
        }
      }

      row.push(normalizeText(current));
      result.push(row);
    }

    return result;
  };

  const generateFieldPreview = (data: string[][]): FieldPreview => {
    if (data.length < 2) {
      throw new Error(
        "Файл должен содержать заголовки и хотя бы одну строку данных",
      );
    }

    const headers = data[0].map((h) => normalizeText(String(h || "")));

    // Generate stable header IDs for React keys
    const headerIds = headers.map(
      (h, idx) =>
        `header-${idx}-${h.replace(/\s+/g, "-").toLowerCase() || "col"}`,
    );

    const mapping = detectColumnMapping(headers);

    const mappings: ColumnMapping[] = Object.entries(mapping).map(
      ([field, columnIndex]) => ({
        field,
        columnIndex,
        columnName: headers[columnIndex],
        confidence: getConfidenceLevel(headers[columnIndex], field),
        sampleValues: data
          .slice(1, 4)
          .map((row) => normalizeText(row[columnIndex] || ""))
          .filter((v) => v),
        // Stable ID for React keys
        id: `mapping-${field}-${columnIndex}`,
      }),
    );

    const sampleRows = data.slice(1, 6);

    return {
      headers,
      headerIds,
      mappings,
      sampleRows,
      totalRows: data.length - 1,
    };
  };

  const handleFileSelect = async (file: File) => {
    setExcelFile(file);
    setIsAnalyzing(true);
    setIsMappingConfirmed(false);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const text = detectAndDecodeText(arrayBuffer);

      const data = parseCSV(text);
      setParsedData(data);

      const preview = generateFieldPreview(data);
      setFieldPreview(preview);

      const initialMapping: Record<string, number> = {};
      for (const m of preview.mappings) {
        initialMapping[m.field] = m.columnIndex;
      }
      setEditingMapping(initialMapping);

      setDialogMode("preview");
      toast.success("Файл проанализирован. Проверьте соответствие колонок.");
    } catch (error: any) {
      toast.error(`Ошибка анализа файла: ${error.message}`);
      console.error(error);
      setExcelFile(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const parseDateSafely = (
    dateStr: string,
    fieldName: string,
    rowIndex: number,
    validationErrors: ValidationResult[],
  ): bigint => {
    const now = BigInt(Date.now() * 1000000);

    if (!dateStr || dateStr.trim() === "") {
      validationErrors.push({
        row: rowIndex,
        field: fieldName,
        value: dateStr,
        error: "Дата не указана, используется текущая дата",
      });
      return now;
    }

    const cleanDateStr = normalizeText(dateStr);

    const formats = [
      /^(\d{4})-(\d{2})-(\d{2})$/,
      /^(\d{2})\.(\d{2})\.(\d{4})$/,
      /^(\d{2})\/(\d{2})\/(\d{4})$/,
    ];

    for (const format of formats) {
      const match = cleanDateStr.match(format);
      if (match) {
        let year: number;
        let month: number;
        let day: number;

        if (format.source.startsWith("^(\\d{4})")) {
          [, year, month, day] = match.map(Number);
        } else {
          [, day, month, year] = match.map(Number);
        }

        const date = new Date(year, month - 1, day);
        if (
          !Number.isNaN(date.getTime()) &&
          date.getFullYear() === year &&
          date.getMonth() === month - 1 &&
          date.getDate() === day
        ) {
          return BigInt(date.getTime() * 1000000);
        }
      }
    }

    const date = new Date(cleanDateStr);
    if (!Number.isNaN(date.getTime())) {
      return BigInt(date.getTime() * 1000000);
    }

    validationErrors.push({
      row: rowIndex,
      field: fieldName,
      value: dateStr,
      error: `Неверный формат даты: "${dateStr}". Используйте YYYY-MM-DD, DD.MM.YYYY или DD/MM/YYYY`,
    });
    return now;
  };

  const validateRecord = (
    record: EquipmentImportRecord,
    rowIndex: number,
  ): ValidationResult[] => {
    const errors: ValidationResult[] = [];

    if (!record.serialNumber || record.serialNumber.trim() === "") {
      errors.push({
        row: rowIndex,
        field: "Серийный номер",
        value: record.serialNumber,
        error: "Серийный номер обязателен",
      });
    }

    return errors;
  };

  const parseExcelFileWithMapping = (
    data: string[][],
    mapping: Record<string, number>,
  ): {
    records: EquipmentImportRecord[];
    validationErrors: ValidationResult[];
  } => {
    const records: EquipmentImportRecord[] = [];
    const validationErrors: ValidationResult[] = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (
        !row ||
        row.length === 0 ||
        row.every((cell) => !cell || cell.trim() === "")
      ) {
        continue;
      }

      const getValue = (field: string, defaultValue = "") => {
        const index = mapping[field];
        return index !== undefined && row[index]
          ? normalizeText(String(row[index]))
          : defaultValue;
      };

      const model = getValue("model", "");
      const serialNumber = getValue("serialNumber", `SN-${Date.now()}-${i}`);
      const purchaseDate = parseDateSafely(
        getValue("purchaseDate"),
        "Дата покупки",
        i + 1,
        validationErrors,
      );
      const warrantyStartDate = parseDateSafely(
        getValue("warrantyStartDate"),
        "Дата начала гарантии",
        i + 1,
        validationErrors,
      );
      const departDate = parseDateSafely(
        getValue("departDate"),
        "Дата отгрузки",
        i + 1,
        validationErrors,
      );
      const supplierWarranty = parseDateSafely(
        getValue("supplierWarranty"),
        "Срок гарантии поставщика",
        i + 1,
        validationErrors,
      );
      const manufacturerWarranty = parseDateSafely(
        getValue("manufacturerWarranty"),
        "Срок гарантии производителя",
        i + 1,
        validationErrors,
      );
      const contractNumber = getValue("contractNumber", "");
      const supplier = getValue("supplier", "Не указан");
      const location = getValue("location", "Не указан");
      const arcticul = getValue("arcticul", "");
      const specialConditions = getValue("specialConditions", "");
      const customerName = getValue("customerName", "");
      const customerAddress = getValue("customerAddress", "");

      const record: EquipmentImportRecord = {
        model,
        serialNumber,
        purchaseDate,
        warrantyStartDate,
        contractNumber,
        supplier,
        location,
        arcticul,
        departDate,
        supplierWarranty,
        manufacturerWarranty,
        specialConditions,
        customerName,
        customerAddress,
      };

      const recordErrors = validateRecord(record, i + 1);
      validationErrors.push(...recordErrors);

      if (recordErrors.length === 0) {
        records.push(record);
      }
    }

    return { records, validationErrors };
  };

  const processBatchAsync = async (
    batch: EquipmentImportRecord[],
    batchIndex: number,
    totalBatches: number,
  ): Promise<{
    savedCount: number;
    failedCount: number;
    errors: ImportError[];
  }> => {
    try {
      const result = await batchSaveEquipment.mutateAsync(batch);
      return {
        savedCount: Number(result.savedCount),
        failedCount: Number(result.failedCount),
        errors: result.validationErrors,
      };
    } catch (error: any) {
      console.error(
        `Ошибка обработки пакета ${batchIndex + 1}/${totalBatches}:`,
        error,
      );
      return {
        savedCount: 0,
        failedCount: batch.length,
        errors: [
          {
            __kind__: "invalidData" as const,
            invalidData: {
              row: BigInt(batchIndex * BATCH_SIZE),
              message: error.message || "Ошибка обработки пакета",
            },
          },
        ],
      };
    }
  };

  const handleConfirmMapping = () => {
    setIsMappingConfirmed(true);
    toast.success(
      'Соответствие колонок подтверждено. Нажмите "Начать интеграцию" для запуска импорта.',
    );
  };

  const handleStartIntegration = async () => {
    if (!parsedData || !fieldPreview) {
      toast.error("Нет данных для импорта");
      return;
    }

    // Close preview dialog before starting processing
    setDialogMode("none");

    // Wait for dialog to fully close before starting processing
    await new Promise((resolve) => setTimeout(resolve, 100));

    const importStartTime = Date.now();
    setImportState({
      isProcessing: true,
      progress: 5,
      status: "Валидация данных с подтвержденными соответствиями...",
      processedRecords: 0,
      totalRecords: 0,
      currentBatch: 0,
      totalBatches: 0,
      processingSpeed: 0,
      estimatedTimeRemaining: 0,
      skippedCount: 0,
      startTime: importStartTime,
    });

    try {
      toast.info(
        "Валидация данных с подтвержденными соответствиями колонок...",
      );

      const { records, validationErrors } = parseExcelFileWithMapping(
        parsedData,
        editingMapping,
      );

      const skipped = parsedData.length - 1 - records.length;
      const batches = Math.ceil(records.length / BATCH_SIZE);

      setImportState((prev) => ({
        ...prev,
        progress: 10,
        status: `Валидировано ${records.length} записей (пропущено ${skipped}). Разделение на ${batches} пакетов...`,
        totalRecords: records.length,
        totalBatches: batches,
        skippedCount: skipped,
      }));

      if (records.length === 0) {
        toast.error("Нет валидных данных для импорта");

        setImportResults({
          totalRows: parsedData.length - 1,
          successCount: 0,
          failureCount: 0,
          duplicateCount: 0,
          skippedCount: skipped,
          errors: [],
          validationErrors: validationErrors,
          processingTime: 0,
          averageSpeed: 0,
          mappingAccuracy: 0,
        });
        setDialogMode("results");

        setImportState({
          isProcessing: false,
          progress: 0,
          status: "",
          processedRecords: 0,
          totalRecords: 0,
          currentBatch: 0,
          totalBatches: 0,
          processingSpeed: 0,
          estimatedTimeRemaining: 0,
          skippedCount: 0,
          startTime: 0,
        });
        return;
      }

      let totalSaved = 0;
      let totalFailed = 0;
      const allErrors: ImportError[] = [];

      toast.info(
        `Начало асинхронной пакетной обработки: ${batches} пакетов по ${BATCH_SIZE} записей`,
      );

      for (let i = 0; i < batches; i++) {
        const batchStart = i * BATCH_SIZE;
        const batchEnd = Math.min(batchStart + BATCH_SIZE, records.length);
        const batch = records.slice(batchStart, batchEnd);

        setImportState((prev) => ({
          ...prev,
          currentBatch: i + 1,
          status: `Обработка пакета ${i + 1} из ${batches} (записи ${batchStart + 1}-${batchEnd})...`,
        }));

        const batchResult = await processBatchAsync(batch, i, batches);

        totalSaved += batchResult.savedCount;
        totalFailed += batchResult.failedCount;
        allErrors.push(...batchResult.errors);

        const processedSoFar = batchEnd;
        const elapsed = (Date.now() - importStartTime) / 1000;
        const speed = processedSoFar / elapsed;
        const remaining = records.length - processedSoFar;
        const timeRemaining = speed > 0 ? remaining / speed : 0;
        const progress =
          10 + Math.floor((processedSoFar / records.length) * 75);

        setImportState((prev) => ({
          ...prev,
          processedRecords: processedSoFar,
          processingSpeed: Math.round(speed),
          estimatedTimeRemaining: Math.round(timeRemaining),
          progress,
        }));

        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      setImportState((prev) => ({
        ...prev,
        progress: 90,
        status: "Обновление списка оборудования...",
      }));

      toast.info("Обновление списка оборудования...");
      await refetchEquipment();

      setImportState((prev) => ({
        ...prev,
        progress: 100,
        status: "Импорт завершен",
      }));

      const duplicateCount = allErrors.filter(
        (e) => "__kind__" in e && e.__kind__ === "duplicateSerial",
      ).length;

      const processingTime = (Date.now() - importStartTime) / 1000;
      const averageSpeed = records.length / processingTime;

      const correctMappings = fieldPreview.mappings.filter(
        (m) => m.confidence === "high",
      ).length;
      const mappingAccuracy =
        (correctMappings / fieldPreview.mappings.length) * 100;

      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "Excel импорт с улучшенной валидацией",
        status: totalFailed > 0 || skipped > 0 ? "warning" : "success",
        details: `Обработано: ${records.length} в ${batches} пакетах, Добавлено: ${totalSaved}, Пропущено: ${skipped}, Дубликатов: ${duplicateCount}, Ошибок: ${totalFailed} | Точность соответствия: ${mappingAccuracy.toFixed(0)}% | Время: ${processingTime.toFixed(2)}с`,
      });

      setImportResults({
        totalRows: parsedData.length - 1,
        successCount: totalSaved,
        failureCount: totalFailed,
        duplicateCount: duplicateCount,
        skippedCount: skipped,
        errors: allErrors,
        validationErrors: validationErrors,
        processingTime: processingTime,
        averageSpeed: averageSpeed,
        mappingAccuracy: mappingAccuracy,
      });
      setDialogMode("results");

      if (totalFailed === 0 && duplicateCount === 0 && skipped === 0) {
        toast.success(
          `Успешно импортировано ${totalSaved} записей оборудования за ${processingTime.toFixed(1)}с`,
        );
      } else if (totalSaved > 0) {
        toast.warning(
          `Импорт завершен: добавлено ${totalSaved}, пропущено ${skipped}, дубликатов ${duplicateCount}, ошибок ${totalFailed}`,
          { duration: 5000 },
        );
      } else {
        toast.error(
          `Импорт не выполнен: пропущено ${skipped}, дубликатов ${duplicateCount}, ошибок ${totalFailed}`,
          { duration: 5000 },
        );
      }

      setExcelFile(null);
      setParsedData(null);
      setFieldPreview(null);
      setIsMappingConfirmed(false);
    } catch (error: any) {
      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "Ошибка Excel импорта",
        status: "error",
        details: error.message || "Неизвестная ошибка",
      });
      toast.error(
        `Ошибка при импорте: ${error.message || "Неизвестная ошибка"}`,
      );
      console.error(error);
    } finally {
      setImportState({
        isProcessing: false,
        progress: 0,
        status: "",
        processedRecords: 0,
        totalRecords: 0,
        currentBatch: 0,
        totalBatches: 0,
        processingSpeed: 0,
        estimatedTimeRemaining: 0,
        skippedCount: 0,
        startTime: 0,
      });
    }
  };

  const handleJsonExport = async () => {
    try {
      const equipment = await exportEquipment.mutateAsync();

      const dataStr = JSON.stringify(equipment, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `equipment-export-${new Date().toISOString().split("T")[0]}.json`;
      link.click();

      URL.revokeObjectURL(url);

      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "JSON экспорт",
        status: "success",
        details: `Экспортировано ${equipment.length} записей`,
      });

      toast.success("Данные экспортированы");
    } catch (error: any) {
      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "Ошибка JSON экспорта",
        status: "error",
        details: error.message || "Неизвестная ошибка",
      });
      toast.error("Ошибка при экспорте");
      console.error(error);
    }
  };

  const handleCsvExport = async () => {
    try {
      const equipment = await exportEquipment.mutateAsync();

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
      const rows = equipment.map((e) => [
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

      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "CSV экспорт",
        status: "success",
        details: `Экспортировано ${equipment.length} записей`,
      });

      toast.success("Данные экспортированы");
    } catch (error: any) {
      await addLog.mutateAsync({
        timestamp: BigInt(Date.now() * 1000000),
        message: "Ошибка CSV экспорта",
        status: "error",
        details: error.message || "Неизвестная ошибка",
      });
      toast.error("Ошибка при экспорте");
      console.error(error);
    }
  };

  const formatTimestamp = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    return date.toLocaleString("ru-RU");
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}с`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}м ${secs}с`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge className="bg-green-500">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Успешно
          </Badge>
        );
      case "error":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Ошибка
          </Badge>
        );
      case "warning":
        return (
          <Badge className="bg-yellow-500">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Предупреждение
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />В процессе
          </Badge>
        );
    }
  };

  const getConfidenceBadge = (confidence: "high" | "medium" | "low") => {
    switch (confidence) {
      case "high":
        return (
          <Badge className="bg-green-500 text-xs">
            <Check className="w-3 h-3 mr-1" />
            Высокая
          </Badge>
        );
      case "medium":
        return (
          <Badge className="bg-yellow-500 text-xs">
            <AlertCircle className="w-3 h-3 mr-1" />
            Средняя
          </Badge>
        );
      case "low":
        return (
          <Badge variant="destructive" className="text-xs">
            <X className="w-3 h-3 mr-1" />
            Низкая
          </Badge>
        );
    }
  };

  const getErrorMessage = (error: ImportError): string => {
    if ("duplicateSerial" in error) {
      return `Дубликат серийного номера: ${error.duplicateSerial.serialNumber}`;
    }
    if ("invalidData" in error) {
      return `Строка ${error.invalidData.row}: ${error.invalidData.message}`;
    }
    if ("rowError" in error) {
      return `Строка ${error.rowError.row}: ${error.rowError.error}`;
    }
    return "Неизвестная ошибка";
  };

  const fieldLabels: Record<string, string> = {
    name: "Название",
    model: "Модель",
    arcticul: "Артикул модели по каталогу",
    serialNumber: "Серийный номер",
    purchaseDate: "Дата покупки",
    warrantyStartDate: "Дата начала гарантии",
    departDate: "Дата отгрузки",
    supplierWarranty: "Срок гарантии Поставщика",
    manufacturerWarranty: "Срок гарантии Производителя",
    specialConditions: "Особые условия предоставления",
    contractNumber: "Номер договора",
    supplier: "Поставщик",
    customerName: "Наименование заказчика",
    customerAddress: "Адрес заказчика",
    location: "Местоположение",
  };

  const handleCloseDialog = () => {
    setDialogMode("none");
    setExcelFile(null);
    setParsedData(null);
    setFieldPreview(null);
    setIsMappingConfirmed(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Интеграции</h1>
          <p className="text-muted-foreground">
            Управление интеграциями с внешними системами и обмен данными
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => setDialogMode("import")}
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
                  onClick={handleCsvExport}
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
        </div>
      </div>

      <Tabs defaultValue="config" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="config">
            <Settings className="w-4 h-4 mr-2" />
            Конфигурация
          </TabsTrigger>
          <TabsTrigger value="import">
            <Upload className="w-4 h-4 mr-2" />
            Импорт
          </TabsTrigger>
          <TabsTrigger value="export">
            <Download className="w-4 h-4 mr-2" />
            Экспорт
          </TabsTrigger>
          <TabsTrigger value="logs">
            <FileJson className="w-4 h-4 mr-2" />
            Логи
          </TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Настройки API</CardTitle>
              <CardDescription>
                Конфигурация подключения к внешним системам (ERP, 1С, SAP)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="api-token" className="flex items-center gap-2">
                  <Key className="w-4 h-4" />
                  API токен
                </Label>
                <Input
                  id="api-token"
                  type="password"
                  placeholder="Введите API токен"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Токен для аутентификации webhook запросов
                </p>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="endpoint-url"
                  className="flex items-center gap-2"
                >
                  <LinkIcon className="w-4 h-4" />
                  URL внешней системы
                </Label>
                <Input
                  id="endpoint-url"
                  type="url"
                  placeholder="https://api.example.com/equipment"
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Адрес API внешней системы для синхронизации
                </p>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="sync-schedule"
                  className="flex items-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  Расписание синхронизации
                </Label>
                <Input
                  id="sync-schedule"
                  placeholder="Каждый день в 02:00"
                  value={syncSchedule}
                  onChange={(e) => setSyncSchedule(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Описание расписания автоматической синхронизации
                </p>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Статус интеграции</p>
                  <p className="text-xs text-muted-foreground">
                    {config?.lastSync
                      ? `Последняя синхронизация: ${formatTimestamp(config.lastSync)}`
                      : "Синхронизация не выполнялась"}
                  </p>
                </div>
                {config && getStatusBadge(config.status)}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleSaveConfig}
                  disabled={setConfig.isPending}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600"
                >
                  {setConfig.isPending
                    ? "Сохранение..."
                    : "Сохранить конфигурацию"}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleManualSync}
                  disabled={isSyncing || !endpointUrl}
                >
                  <RefreshCw
                    className={`w-4 h-4 mr-2 ${isSyncing ? "animate-spin" : ""}`}
                  />
                  {isSyncing ? "Синхронизация..." : "Синхронизировать сейчас"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Webhook endpoints</CardTitle>
              <CardDescription>
                Используйте эти endpoints для интеграции с внешними системами
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-mono mb-1">
                  POST /webhookImportEquipment
                </p>
                <p className="text-xs text-muted-foreground">
                  Импорт оборудования
                </p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-mono mb-1">
                  POST /webhookUpdateEquipment
                </p>
                <p className="text-xs text-muted-foreground">
                  Обновление оборудования
                </p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-mono mb-1">
                  POST /webhookDeleteEquipment
                </p>
                <p className="text-xs text-muted-foreground">
                  Удаление оборудования
                </p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-mono mb-1">
                  GET /webhookExportEquipment
                </p>
                <p className="text-xs text-muted-foreground">
                  Экспорт оборудования
                </p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-mono mb-1">
                  GET /webhookExportWarrantyCases
                </p>
                <p className="text-xs text-muted-foreground">
                  Экспорт гарантийных случаев
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                Улучшенный AI-импорт с предпросмотром соответствий
              </CardTitle>
              <CardDescription>
                Загрузите CSV файл для автоматического импорта с
                интеллектуальным распознаванием колонок, предпросмотром
                соответствий и детальной валидацией
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Eye className="h-4 w-4 text-blue-600" />
                <AlertTitle>Предпросмотр соответствий колонок</AlertTitle>
                <AlertDescription>
                  Перед импортом система покажет обнаруженные соответствия
                  колонок с уровнями уверенности. Вы сможете вручную
                  скорректировать неправильные соответствия перед началом
                  обработки данных.
                </AlertDescription>
              </Alert>

              <Alert>
                <Layers className="h-4 w-4 text-blue-600" />
                <AlertTitle>Детальная валидация данных</AlertTitle>
                <AlertDescription>
                  Система проверяет каждую строку на корректность данных:
                  форматы дат, числовые значения, обязательные поля. Все ошибки
                  валидации будут показаны с указанием строки и поля.
                </AlertDescription>
              </Alert>

              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <Input
                  type="file"
                  accept=".csv,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                  }}
                  className="max-w-xs mx-auto"
                  disabled={isAnalyzing}
                />
                {excelFile && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Выбран файл: {excelFile.name}
                  </p>
                )}
                {isAnalyzing && (
                  <p className="text-sm text-blue-600 mt-2 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Анализ файла...
                  </p>
                )}
              </div>

              {importState.isProcessing && importState.progress > 0 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{importState.status}</span>
                      <span className="text-muted-foreground">
                        {importState.progress}%
                      </span>
                    </div>
                    <Progress value={importState.progress} className="h-2" />
                  </div>

                  {importState.totalRecords > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <Database className="w-4 h-4 text-blue-600" />
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Обработано
                              </p>
                              <p className="text-lg font-bold">
                                {importState.processedRecords} /{" "}
                                {importState.totalRecords}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-950 dark:to-violet-950 border-purple-200 dark:border-purple-800">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-purple-600" />
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Пакет
                              </p>
                              <p className="text-lg font-bold">
                                {importState.currentBatch} /{" "}
                                {importState.totalBatches}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 border-green-200 dark:border-green-800">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <Activity className="w-4 h-4 text-green-600" />
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Скорость
                              </p>
                              <p className="text-lg font-bold">
                                {importState.processingSpeed} зап/с
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950 dark:to-amber-950 border-orange-200 dark:border-orange-800">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-orange-600" />
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Осталось
                              </p>
                              <p className="text-lg font-bold">
                                {formatTime(importState.estimatedTimeRemaining)}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-blue-600" />
                  Улучшенные возможности:
                </p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>
                    • Автоматическое определение кодировки (UTF-8, Windows-1251,
                    CP1252)
                  </li>
                  <li>
                    • Автоматическое определение разделителя CSV (точка с
                    запятой, запятая, табуляция)
                  </li>
                  <li>• Корректная обработка русских и английских символов</li>
                  <li>• Удаление BOM-маркеров и невидимых символов</li>
                  <li>
                    • Интеллектуальное распознавание всех полей оборудования
                    включая расширенные атрибуты
                  </li>
                  <li>• Нормализация заголовков с удалением спецсимволов</li>
                  <li>• Предпросмотр соответствий колонок перед импортом</li>
                  <li>• Ручная корректировка неправильных соответствий</li>
                  <li>
                    • Безопасное преобразование дат (YYYY-MM-DD, DD.MM.YYYY,
                    DD/MM/YYYY)
                  </li>
                  <li>• Детальная валидация каждой строки и поля</li>
                  <li>• Отчеты об ошибках с указанием строки и поля</li>
                  <li>
                    • Асинхронная пакетная обработка ({BATCH_SIZE} записей за
                    раз)
                  </li>
                  <li>• Статистика точности соответствия колонок</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {allEquipment.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Импортированное оборудование</CardTitle>
                <CardDescription>
                  Просмотр импортированных данных с расширенными полями
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] w-full">
                  <div className="min-w-max">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            ID
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Название
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Артикул модели по каталогу
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Модель
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Серийный номер
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Поставщик
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Отдел
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Дата отгрузки
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Срок гарантии Поставщика
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Срок гарантии Производителя
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Особые условия предоставления
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Наименование заказчика
                          </TableHead>
                          <TableHead className="text-xs font-semibold whitespace-nowrap px-3 py-2">
                            Адрес заказчика
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allEquipment.slice(0, 10).map((eq) => (
                          <TableRow key={eq.id} className="hover:bg-muted/30">
                            <TableCell className="text-xs px-3 py-2">
                              {eq.id}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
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
                              {new Date(
                                Number(eq.departDate) / 1000000,
                              ).toLocaleDateString("ru-RU")}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {new Date(
                                Number(eq.supplierWarranty) / 1000000,
                              ).toLocaleDateString("ru-RU")}
                            </TableCell>
                            <TableCell className="text-xs px-3 py-2">
                              {new Date(
                                Number(eq.manufacturerWarranty) / 1000000,
                              ).toLocaleDateString("ru-RU")}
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
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </ScrollArea>
                {allEquipment.length > 10 && (
                  <p className="text-xs text-muted-foreground text-center mt-2">
                    Показано 10 из {allEquipment.length} записей
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="export" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Экспорт данных</CardTitle>
              <CardDescription>
                Выгрузите данные об оборудовании в различных форматах
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileJson className="w-5 h-5" />
                      JSON формат
                    </CardTitle>
                    <CardDescription>
                      Полная структура данных для программной обработки
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={handleJsonExport}
                      disabled={exportEquipment.isPending}
                      className="w-full"
                      variant="outline"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Экспорт JSON
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5" />
                      CSV формат
                    </CardTitle>
                    <CardDescription>
                      Табличный формат для Excel и других программ
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      onClick={handleCsvExport}
                      disabled={exportEquipment.isPending}
                      className="w-full"
                      variant="outline"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Экспорт CSV
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Журнал интеграций</CardTitle>
              <CardDescription>
                История синхронизаций и операций импорта/экспорта
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                {logs.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileJson className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Журнал пуст</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {logs.map((log, index) => (
                      <div
                        key={`log-${index}-${String(log.message ?? "").slice(0, 20)}`}
                        className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getStatusBadge(log.status)}
                            <span className="font-medium">{log.message}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatTimestamp(log.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {log.details}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Single Dialog - only one can be open at a time */}
      <Dialog
        open={dialogMode !== "none"}
        onOpenChange={(open) => !open && handleCloseDialog()}
      >
        <DialogContent
          className={
            dialogMode === "preview"
              ? "max-w-7xl max-h-[90vh] overflow-hidden flex flex-col"
              : dialogMode === "results"
                ? "max-w-3xl max-h-[85vh]"
                : ""
          }
        >
          {dialogMode === "import" && (
            <>
              <DialogHeader>
                <DialogTitle>Импорт оборудования</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <Input
                    type="file"
                    accept=".csv,.txt"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setDialogMode("none");
                        // Wait for dialog to close before opening preview
                        setTimeout(() => handleFileSelect(file), 100);
                      }
                    }}
                    className="max-w-xs mx-auto"
                  />
                  <p className="text-sm text-muted-foreground mt-2">
                    Выберите CSV файл для импорта
                  </p>
                </div>
              </div>
            </>
          )}

          {dialogMode === "preview" && fieldPreview && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-blue-600" />
                  Предпросмотр соответствий колонок
                </DialogTitle>
                <DialogDescription>
                  Проверьте правильность определения колонок. Вы можете вручную
                  изменить соответствия перед импортом.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                <Alert>
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <AlertTitle>
                    Обнаружено {fieldPreview.totalRows} строк данных
                  </AlertTitle>
                  <AlertDescription>
                    Система автоматически определила соответствия колонок.
                    Зеленые метки указывают на высокую уверенность.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Edit3 className="w-5 h-5 text-blue-600" />
                    Соответствие колонок
                  </h3>
                  <Separator />
                  <ScrollArea className="h-[220px] pr-4">
                    <div className="space-y-2">
                      {Object.keys(fieldLabels).map((field) => {
                        const mapping = fieldPreview.mappings.find(
                          (m) => m.field === field,
                        );
                        const currentIndex = editingMapping[field];

                        return (
                          <div
                            key={field}
                            className="flex items-center gap-3 p-3 border rounded-lg bg-background"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Label className="font-medium text-sm">
                                  {fieldLabels[field]}
                                </Label>
                                {mapping &&
                                  getConfidenceBadge(mapping.confidence)}
                              </div>
                              <div className="flex items-center gap-2">
                                <Select
                                  value={
                                    currentIndex !== undefined
                                      ? String(currentIndex)
                                      : "none"
                                  }
                                  onValueChange={(value) => {
                                    if (value !== "none") {
                                      setEditingMapping((prev) => ({
                                        ...prev,
                                        [field]: Number.parseInt(value),
                                      }));
                                    }
                                  }}
                                >
                                  <SelectTrigger className="w-[280px] h-8 text-xs">
                                    <SelectValue placeholder="Выберите колонку" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">
                                      Выберите колонку
                                    </SelectItem>
                                    {fieldPreview.headers.map(
                                      (header, index) => (
                                        <SelectItem
                                          key={fieldPreview.headerIds[index]}
                                          value={String(index)}
                                          className="text-xs"
                                        >
                                          {header || `Колонка ${index + 1}`}
                                        </SelectItem>
                                      ),
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                            {mapping && mapping.sampleValues.length > 0 && (
                              <div className="flex-1 p-2 bg-muted rounded text-xs">
                                <p className="text-muted-foreground mb-1">
                                  Примеры:
                                </p>
                                <p className="font-mono truncate">
                                  {mapping.sampleValues.slice(0, 2).join(", ")}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </div>

                <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Eye className="w-5 h-5 text-blue-600" />
                    Предпросмотр данных
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Первые 5 строк из файла
                  </p>
                  <Separator />
                  <ScrollArea className="h-[280px] w-full">
                    <div className="min-w-max">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="text-xs font-semibold whitespace-nowrap px-4 py-3 border-r">
                              №
                            </TableHead>
                            {fieldPreview.headers.map((header, idx) => (
                              <TableHead
                                key={fieldPreview.headerIds[idx]}
                                className="text-xs font-semibold whitespace-nowrap px-4 py-3 border-r min-w-[120px]"
                              >
                                {header || `Колонка ${idx + 1}`}
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {fieldPreview.sampleRows.map((row, rowIdx) => (
                            <TableRow
                              key={
                                row[0]
                                  ? `row-${String(row[0]).slice(0, 20)}-${rowIdx}`
                                  : `row-empty-${rowIdx}`
                              }
                              className="hover:bg-muted/30"
                            >
                              <TableCell className="text-xs font-medium px-4 py-3 border-r bg-muted/20">
                                {rowIdx + 1}
                              </TableCell>
                              {row.map((cell, cellIdx) => (
                                <TableCell
                                  key={`col-${cellIdx}-${String(cell).slice(0, 10)}`}
                                  className="text-xs px-4 py-3 border-r"
                                >
                                  {cell || "-"}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </ScrollArea>
                </div>

                <div className="space-y-3 p-4 border rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Play className="w-5 h-5 text-blue-600" />
                    Начать интеграцию
                  </h3>
                  <Separator />
                  {!isMappingConfirmed ? (
                    <div className="space-y-3">
                      <Alert>
                        <AlertCircle className="h-4 w-4 text-blue-600" />
                        <AlertDescription>
                          Проверьте соответствие колонок выше и подтвердите их
                          перед началом импорта данных.
                        </AlertDescription>
                      </Alert>
                      <Button
                        onClick={handleConfirmMapping}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                        size="lg"
                      >
                        <CheckCircle2 className="w-5 h-5 mr-2" />
                        Подтвердить соответствия
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <AlertDescription>
                          Соответствия колонок подтверждены. Нажмите кнопку ниже
                          для запуска процесса импорта.
                        </AlertDescription>
                      </Alert>
                      <Button
                        onClick={handleStartIntegration}
                        className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                        size="lg"
                      >
                        <Play className="w-5 h-5 mr-2" />
                        Начать интеграцию
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="border-t pt-4">
                <Button variant="outline" onClick={handleCloseDialog}>
                  Отмена
                </Button>
              </DialogFooter>
            </>
          )}

          {dialogMode === "results" && importResults && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {importResults.failureCount === 0 &&
                  importResults.duplicateCount === 0 &&
                  importResults.skippedCount === 0 ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      Импорт завершен успешно
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-5 h-5 text-yellow-500" />
                      Импорт завершен с предупреждениями
                    </>
                  )}
                </DialogTitle>
                <DialogDescription>
                  Детальные результаты обработки импортированных данных
                </DialogDescription>
              </DialogHeader>

              <ScrollArea className="max-h-[calc(85vh-200px)] pr-4">
                <div className="space-y-4">
                  <Alert
                    className={
                      importResults.successCount > 0
                        ? "border-green-500 bg-green-50 dark:bg-green-950"
                        : ""
                    }
                  >
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertTitle>Сводка результатов</AlertTitle>
                    <AlertDescription className="mt-2 space-y-1">
                      <p>
                        Всего строк в файле:{" "}
                        <strong>{importResults.totalRows}</strong>
                      </p>
                      <p className="text-green-600">
                        Успешно добавлено:{" "}
                        <strong>{importResults.successCount}</strong>
                      </p>
                      {importResults.skippedCount > 0 && (
                        <p className="text-orange-600">
                          Пропущено (ошибки валидации):{" "}
                          <strong>{importResults.skippedCount}</strong>
                        </p>
                      )}
                      {importResults.duplicateCount > 0 && (
                        <p className="text-yellow-600">
                          Дубликаты серийных номеров:{" "}
                          <strong>{importResults.duplicateCount}</strong>
                        </p>
                      )}
                      {importResults.failureCount > 0 && (
                        <p className="text-red-600">
                          Ошибок сохранения:{" "}
                          <strong>{importResults.failureCount}</strong>
                        </p>
                      )}
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold">
                            {importResults.totalRows}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Всего строк
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-green-600">
                            {importResults.successCount}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Добавлено
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-orange-600">
                            {importResults.skippedCount}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Пропущено
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-yellow-600">
                            {importResults.duplicateCount}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Дубликатов
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-destructive">
                            {importResults.failureCount}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Ошибок
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-blue-600">
                            {importResults.mappingAccuracy.toFixed(0)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Точность
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-blue-600" />
                        Метрики производительности
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Время обработки:
                        </span>
                        <span className="font-medium">
                          {importResults.processingTime.toFixed(2)} секунд
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Средняя скорость:
                        </span>
                        <span className="font-medium">
                          {importResults.averageSpeed.toFixed(0)} записей/сек
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Точность соответствия:
                        </span>
                        <span className="font-medium">
                          {importResults.mappingAccuracy.toFixed(0)}%
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Метод обработки:
                        </span>
                        <span className="font-medium">
                          Асинхронная пакетная ({BATCH_SIZE} зап/пакет)
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  {importResults.validationErrors.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-orange-600" />
                        Ошибки валидации (
                        {importResults.validationErrors.length})
                      </h4>
                      <ScrollArea className="h-[200px] border rounded-lg p-4">
                        <div className="space-y-2">
                          {importResults.validationErrors
                            .slice(0, 50)
                            .map((error, index) => (
                              <Alert
                                key={`verr-${error.row}-${error.field}-${index}`}
                                className="py-2"
                              >
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription className="text-xs">
                                  <strong>
                                    Строка {error.row}, поле "{error.field}":
                                  </strong>{" "}
                                  {error.error}
                                  {error.value && (
                                    <span className="text-muted-foreground">
                                      {" "}
                                      (значение: "{error.value}")
                                    </span>
                                  )}
                                </AlertDescription>
                              </Alert>
                            ))}
                          {importResults.validationErrors.length > 50 && (
                            <p className="text-xs text-muted-foreground text-center">
                              ... и еще{" "}
                              {importResults.validationErrors.length - 50}{" "}
                              ошибок
                            </p>
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  )}

                  {importResults.errors.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-destructive" />
                        Ошибки сохранения и дубликаты (
                        {importResults.errors.length})
                      </h4>
                      <ScrollArea className="h-[200px] border rounded-lg p-4">
                        <div className="space-y-2">
                          {importResults.errors.map((error, index) => (
                            <Alert
                              key={`err-${index}-${"duplicateSerial" in error ? "dup" : "row"}`}
                              variant={
                                "duplicateSerial" in error
                                  ? "default"
                                  : "destructive"
                              }
                              className="py-2"
                            >
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription className="text-xs">
                                {getErrorMessage(error)}
                              </AlertDescription>
                            </Alert>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </div>
              </ScrollArea>

              <DialogFooter>
                <Button onClick={() => setDialogMode("none")}>Закрыть</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
