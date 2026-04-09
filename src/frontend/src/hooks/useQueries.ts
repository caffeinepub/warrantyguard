import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Contract,
  DateRangeFilters,
  Equipment,
  EquipmentImportRecord,
  FilterOptions,
  ImportError,
  IntegrationConfig,
  IntegrationLog,
  NotificationSettings,
  UserProfile,
  WarrantyCase,
} from "../backend";
import { useActor } from "./useActor";

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Actor not available");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useGetAllEquipment() {
  const { actor, isFetching } = useActor();

  return useQuery<Equipment[]>({
    queryKey: ["equipment", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllEquipment();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMyEquipment() {
  const { actor, isFetching } = useActor();

  return useQuery<Equipment[]>({
    queryKey: ["equipment", "my"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyEquipment();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddEquipment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (equipment: Equipment) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addEquipment(equipment);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useUpdateEquipment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (equipment: Equipment) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateEquipment(equipment);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useDeleteEquipment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteEquipment(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useExtendEquipmentWarranty() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      extensionMonths,
    }: { id: string; extensionMonths: number }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.extendEquipmentWarranty(id, BigInt(extensionMonths));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useGetAllWarrantyCases() {
  const { actor, isFetching } = useActor();

  return useQuery<WarrantyCase[]>({
    queryKey: ["warrantyCases", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllWarrantyCases();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMyWarrantyCases() {
  const { actor, isFetching } = useActor();

  return useQuery<WarrantyCase[]>({
    queryKey: ["warrantyCases", "my"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyWarrantyCases();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddWarrantyCase() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (warrantyCase: WarrantyCase) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addWarrantyCase(warrantyCase);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warrantyCases"] });
    },
  });
}

export function useUpdateWarrantyCase() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (warrantyCase: WarrantyCase) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateWarrantyCase(warrantyCase);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warrantyCases"] });
    },
  });
}

export function useDeleteWarrantyCase() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteWarrantyCase(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warrantyCases"] });
    },
  });
}

export function useGetAllDocuments() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ["documents", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDocuments();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMyDocuments() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ["documents", "my"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyDocuments();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetNotificationSettings() {
  const { actor, isFetching } = useActor();

  return useQuery<NotificationSettings | null>({
    queryKey: ["notificationSettings"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getNotificationSettings();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveNotificationSettings() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: NotificationSettings) => {
      if (!actor) throw new Error("Actor not available");
      return actor.saveNotificationSettings(settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificationSettings"] });
    },
  });
}

export function useIsCallerAdmin() {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetSystemStatistics() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ["systemStatistics"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getSystemStatistics();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllUsers() {
  const { actor, isFetching } = useActor();

  return useQuery<Array<[Principal, UserProfile]>>({
    queryKey: ["users", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUsers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useExportAllEquipment() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.exportAllEquipment();
    },
  });
}

export function useGetIntegrationConfig() {
  const { actor, isFetching } = useActor();

  return useQuery<IntegrationConfig | null>({
    queryKey: ["integrationConfig"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getIntegrationConfig();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSetIntegrationConfig() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (config: IntegrationConfig) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setIntegrationConfig(config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrationConfig"] });
    },
  });
}

export function useGetIntegrationLogs() {
  const { actor, isFetching } = useActor();

  return useQuery<IntegrationLog[]>({
    queryKey: ["integrationLogs"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getIntegrationLogs();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddIntegrationLog() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (log: IntegrationLog) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addIntegrationLog(log);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrationLogs"] });
    },
  });
}

export function useMakeHttpGetOutcall() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (url: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.makeHttpGetOutcall(url);
    },
  });
}

export function useMakeHttpPostOutcall() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({ url, body }: { url: string; body: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.makeHttpPostOutcall(url, body);
    },
  });
}

// Contract management hooks
export function useGetAllContracts() {
  const { actor, isFetching } = useActor();

  return useQuery<Contract[]>({
    queryKey: ["contracts", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllContracts();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetContract() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (contractId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.getContract(contractId);
    },
  });
}

export function useAddContract() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contractId,
      contractName,
      startDate,
      endDate,
    }: {
      contractId: string;
      contractName: string;
      startDate: bigint;
      endDate: bigint;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addContract(contractId, contractName, startDate, endDate);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useUpdateContract() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contractId,
      contractName,
      startDate,
      endDate,
    }: {
      contractId: string;
      contractName: string;
      startDate: bigint;
      endDate: bigint;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateContract(contractId, contractName, startDate, endDate);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useDeleteContract() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (contractId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteContract(contractId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useGetEquipmentByContract() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (contractId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.getEquipmentByContract(contractId);
    },
  });
}

export function useGetExpiredAndActiveByContract() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (contractId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.getExpiredAndActiveByContract(contractId);
    },
  });
}

export function useCreateContractFromNumber() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (contractNumber: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createContractFromNumber(contractNumber);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

// AI-powered import hooks
export function useAnalyzeImportFile() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (fileData: Uint8Array) => {
      if (!actor) throw new Error("Actor not available");
      return actor.analyzeImportFile(fileData);
    },
  });
}

export function useValidateImportData() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (mappedData: EquipmentImportRecord[]) => {
      if (!actor) throw new Error("Actor not available");
      return actor.validateImportData(mappedData);
    },
  });
}

export function useProcessImportBatch() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (validatedData: EquipmentImportRecord[]) => {
      if (!actor) throw new Error("Actor not available");
      return actor.processImportBatch(validatedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useBatchSaveEquipmentWithContracts() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (validatedRecords: EquipmentImportRecord[]) => {
      if (!actor) throw new Error("Actor not available");
      return actor.batchSaveEquipmentWithContracts(validatedRecords);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

// Advanced filtering hooks
export function useGetFilterableFieldValues() {
  const { actor, isFetching } = useActor();

  return useQuery<FilterOptions>({
    queryKey: ["filterableFieldValues"],
    queryFn: async () => {
      if (!actor)
        return {
          departments: [],
          suppliers: [],
          contracts: [],
          warrantyStatuses: [],
        };
      return actor.getFilterableFieldValues();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useFilterEquipmentByAllColumns() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({
      nameFilter,
      modelFilter,
      serialFilter,
      supplierFilter,
      locationFilter,
      contractFilter,
      warrantyStatusFilter,
      departmentFilter,
      startDate,
      endDate,
    }: {
      nameFilter: string | null;
      modelFilter: string | null;
      serialFilter: string | null;
      supplierFilter: string | null;
      locationFilter: string | null;
      contractFilter: string | null;
      warrantyStatusFilter: string | null;
      departmentFilter: string | null;
      startDate: bigint | null;
      endDate: bigint | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.filterEquipmentByAllColumns(
        nameFilter,
        modelFilter,
        serialFilter,
        supplierFilter,
        locationFilter,
        contractFilter,
        warrantyStatusFilter,
        departmentFilter,
        startDate,
        endDate,
      );
    },
  });
}

export function useGetEquipmentWithAdvancedFilters() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({
      nameFilter,
      modelFilter,
      serialFilter,
      supplierFilter,
      departmentFilter,
      contractFilter,
      warrantyStatusFilter,
      dateFilters,
    }: {
      nameFilter: string | null;
      modelFilter: string | null;
      serialFilter: string | null;
      supplierFilter: string | null;
      departmentFilter: string | null;
      contractFilter: string | null;
      warrantyStatusFilter: string | null;
      dateFilters: DateRangeFilters | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.getEquipmentWithAdvancedFilters(
        nameFilter,
        modelFilter,
        serialFilter,
        supplierFilter,
        departmentFilter,
        contractFilter,
        warrantyStatusFilter,
        dateFilters,
      );
    },
  });
}
