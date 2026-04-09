import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface Location {
    building: string;
    department: string;
    responsiblePerson: string;
}
export interface DateRangeFilters {
    purchaseDateRange?: [Time, Time];
    warrantyStartRange?: [Time, Time];
    warrantyEndRange?: [Time, Time];
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type Time = bigint;
export interface NotificationSettings {
    enabled: boolean;
    thresholdDays: Array<bigint>;
}
export interface ServiceRecord {
    documents: Array<ExternalBlob>;
    cost: bigint;
    date: Time;
    description: string;
    performedBy: string;
}
export type ImportError = {
    __kind__: "rowError";
    rowError: {
        row: bigint;
        error: string;
    };
} | {
    __kind__: "duplicateSerial";
    duplicateSerial: {
        serialNumber: string;
    };
} | {
    __kind__: "invalidData";
    invalidData: {
        row: bigint;
        message: string;
    };
};
export interface IntegrationLog {
    status: string;
    message: string;
    timestamp: Time;
    details: string;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface EquipmentImportRecord {
    customerName: string;
    model: string;
    purchaseDate: Time;
    supplier: string;
    supplierWarranty: Time;
    contractNumber: string;
    customerAddress: string;
    specialConditions: string;
    serialNumber: string;
    departDate: Time;
    arcticul: string;
    manufacturerWarranty: Time;
    location: string;
    warrantyStartDate: Time;
}
export interface Equipment {
    id: string;
    customerName: string;
    model: string;
    documents: Array<ExternalBlob>;
    purchaseDate: Time;
    modifiedAt: Time;
    supplier: Supplier;
    warrantyPeriodMonths: bigint;
    name: string;
    createdAt: Time;
    createdBy: Principal;
    supplierWarranty: Time;
    warrantyEndDate: Time;
    customerAddress: string;
    specialConditions: string;
    serialNumber: string;
    departDate: Time;
    arcticul: string;
    serviceHistory: Array<ServiceRecord>;
    manufacturerWarranty: Time;
    location: Location;
    contractId: string;
    warrantyStartDate: Time;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface IntegrationConfig {
    status: string;
    syncSchedule: string;
    apiToken: string;
    endpointUrl: string;
    lastSync?: Time;
    nextSync?: Time;
}
export interface FilterOptions {
    departments: Array<string>;
    warrantyStatuses: Array<string>;
    suppliers: Array<string>;
    contracts: Array<string>;
}
export interface WarrantyCase {
    id: string;
    status: CaseStatus;
    documents: Array<ExternalBlob>;
    createdAt: Time;
    createdBy: Principal;
    description: string;
    updatedAt: Time;
    communicationHistory: Array<CommunicationRecord>;
    equipmentId: string;
}
export interface Supplier {
    name: string;
    contactPerson: string;
    email: string;
    address: string;
    phone: string;
}
export interface Contract {
    endDate: Time;
    modifiedAt: Time;
    createdAt: Time;
    contractName: string;
    contractId: string;
    startDate: Time;
}
export interface CommunicationRecord {
    date: Time;
    sender: string;
    message: string;
}
export interface UserProfile {
    name: string;
    email: string;
    phone: string;
    department: string;
}
export enum CaseStatus {
    open = "open",
    completed = "completed",
    rejected = "rejected",
    inProgress = "inProgress"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addContract(contractId: string, contractName: string, startDate: Time, endDate: Time): Promise<void>;
    addEquipment(equipment: Equipment): Promise<void>;
    addIntegrationLog(log: IntegrationLog): Promise<void>;
    addWarrantyCase(warrantyCase: WarrantyCase): Promise<void>;
    adminDeleteEquipment(id: string): Promise<void>;
    adminDeleteWarrantyCase(id: string): Promise<void>;
    analyzeImportFile(_fileData: Uint8Array): Promise<Array<EquipmentImportRecord>>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    batchSaveEquipmentWithContracts(validatedRecords: Array<EquipmentImportRecord>): Promise<{
        failedCount: bigint;
        validationErrors: Array<ImportError>;
        savedCount: bigint;
    }>;
    bulkImportEquipment(equipmentList: Array<Equipment>): Promise<void>;
    createContractFromNumber(contractNumber: string): Promise<void>;
    deleteContract(contractId: string): Promise<void>;
    deleteEquipment(id: string): Promise<void>;
    deleteWarrantyCase(id: string): Promise<void>;
    exportAllEquipment(): Promise<Array<Equipment>>;
    extendEquipmentWarranty(id: string, extensionMonths: bigint): Promise<void>;
    filterEquipmentByAllColumns(nameFilter: string | null, modelFilter: string | null, serialFilter: string | null, supplierFilter: string | null, locationFilter: string | null, contractFilter: string | null, warrantyStatusFilter: string | null, departmentFilter: string | null, startDate: Time | null, endDate: Time | null): Promise<Array<Equipment>>;
    getAllContracts(): Promise<Array<Contract>>;
    getAllDocuments(): Promise<Array<ExternalBlob>>;
    getAllEquipment(): Promise<Array<Equipment>>;
    getAllUsers(): Promise<Array<[Principal, UserProfile]>>;
    getAllWarrantyCases(): Promise<Array<WarrantyCase>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getContract(contractId: string): Promise<Contract | null>;
    getEquipment(id: string): Promise<Equipment | null>;
    getEquipmentByContract(contractId: string): Promise<Array<Equipment>>;
    getEquipmentWithAdvancedFilters(nameFilter: string | null, modelFilter: string | null, serialFilter: string | null, supplierFilter: string | null, departmentFilter: string | null, contractFilter: string | null, warrantyStatusFilter: string | null, dateFilters: DateRangeFilters | null): Promise<Array<Equipment>>;
    getExpiredAndActiveByContract(contractId: string): Promise<{
        active: Array<Equipment>;
        expired: Array<Equipment>;
    }>;
    getFilterableFieldValues(): Promise<FilterOptions>;
    getImportResults(sessionId: string): Promise<{
        errors: Array<ImportError>;
        totalRows: bigint;
        successCount: bigint;
        failureCount: bigint;
    } | null>;
    getIntegrationConfig(): Promise<IntegrationConfig | null>;
    getIntegrationLogs(): Promise<Array<IntegrationLog>>;
    getMyDocuments(): Promise<Array<ExternalBlob>>;
    getMyEquipment(): Promise<Array<Equipment>>;
    getMyWarrantyCases(): Promise<Array<WarrantyCase>>;
    getNotificationSettings(): Promise<NotificationSettings | null>;
    getSystemStatistics(): Promise<{
        totalEquipment: bigint;
        totalWarrantyCases: bigint;
        totalUsers: bigint;
    }>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getWarrantyCase(id: string): Promise<WarrantyCase | null>;
    initializeAccessControl(): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    makeHttpGetOutcall(url: string): Promise<string>;
    makeHttpPostOutcall(url: string, body: string): Promise<string>;
    processImportBatch(validatedData: Array<EquipmentImportRecord>): Promise<{
        errors: Array<ImportError>;
        successCount: bigint;
        failureCount: bigint;
    }>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    saveNotificationSettings(settings: NotificationSettings): Promise<void>;
    setIntegrationConfig(config: IntegrationConfig): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    updateContract(contractId: string, contractName: string, startDate: Time, endDate: Time): Promise<void>;
    updateEquipment(equipment: Equipment): Promise<void>;
    updateWarrantyCase(warrantyCase: WarrantyCase): Promise<void>;
    validateImportData(mappedData: Array<EquipmentImportRecord>): Promise<{
        errors: Array<ImportError>;
        isValid: boolean;
    }>;
    webhookAddIntegrationLog(apiToken: string, log: IntegrationLog): Promise<void>;
    webhookDeleteEquipment(apiToken: string, equipmentId: string): Promise<void>;
    webhookExportEquipment(apiToken: string): Promise<Array<Equipment>>;
    webhookExportWarrantyCases(apiToken: string): Promise<Array<WarrantyCase>>;
    webhookImportEquipment(apiToken: string, equipmentList: Array<Equipment>): Promise<void>;
    webhookUpdateEquipment(apiToken: string, equipment: Equipment): Promise<void>;
}
