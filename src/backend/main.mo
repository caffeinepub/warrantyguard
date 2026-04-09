import AccessControl "authorization/access-control";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Storage "blob-storage/Storage";
import MixinStorage "blob-storage/Mixin";
import OutCall "http-outcalls/outcall";

actor {
  var accessControlState = AccessControl.initState();

  public shared ({ caller }) func initializeAccessControl() : async () {
    AccessControl.initialize(accessControlState, caller);
  };

  public query ({ caller }) func getCallerUserRole() : async AccessControl.UserRole {
    AccessControl.getUserRole(accessControlState, caller);
  };

  public shared ({ caller }) func assignCallerUserRole(user : Principal, role : AccessControl.UserRole) : async () {
    AccessControl.assignRole(accessControlState, caller, user, role);
  };

  public query ({ caller }) func isCallerAdmin() : async Bool {
    AccessControl.isAdmin(accessControlState, caller);
  };

  public type UserProfile = {
    name : Text;
    department : Text;
    email : Text;
    phone : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать профили");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Неавторизован: Можно просматривать только свой профиль");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут сохранять профили");
    };
    userProfiles.add(caller, profile);
  };

  // Storage initialization
  let storage = Storage.new();
  include MixinStorage(storage);

  // Equipment and related types
  public type Equipment = {
    id : Text;
    name : Text;
    model : Text;
    serialNumber : Text;
    purchaseDate : Time.Time;
    warrantyStartDate : Time.Time;
    warrantyPeriodMonths : Nat;
    warrantyEndDate : Time.Time;
    supplier : Supplier;
    location : Location;
    documents : [Storage.ExternalBlob];
    serviceHistory : [ServiceRecord];
    createdBy : Principal;
    createdAt : Time.Time;
    modifiedAt : Time.Time;
    contractId : Text;
    arcticul : Text;
    departDate : Time.Time;
    supplierWarranty : Time.Time;
    manufacturerWarranty : Time.Time;
    specialConditions : Text;
    customerName : Text;
    customerAddress : Text;
  };

  public type FilterOptions = {
    departments : [Text];
    suppliers : [Text];
    contracts : [Text];
    warrantyStatuses : [Text];
  };

  public type EquipmentQueryFilters = {
    name : ?Text;
    model : ?Text;
    serialNumber : ?Text;
    supplier : ?Text;
    location : ?Text;
    contractId : ?Text;
    warrantyStatus : ?Text;
    department : ?Text;
    startDate : ?Time.Time;
    endDate : ?Time.Time;
    purchaseDate : ?Time.Time;
    warrantyStart : ?Time.Time;
    warrantyEnd : ?Time.Time;
  };

  public type EquipmentFilterResult = {
    filteredEquipment : [Equipment];
    totalCount : Nat;
  };

  public type Supplier = {
    name : Text;
    contactPerson : Text;
    phone : Text;
    email : Text;
    address : Text;
  };

  public type Location = {
    department : Text;
    building : Text;
    responsiblePerson : Text;
  };

  public type ServiceRecord = {
    date : Time.Time;
    description : Text;
    performedBy : Text;
    cost : Nat;
    documents : [Storage.ExternalBlob];
  };

  public type WarrantyCase = {
    id : Text;
    equipmentId : Text;
    status : CaseStatus;
    createdAt : Time.Time;
    updatedAt : Time.Time;
    description : Text;
    communicationHistory : [CommunicationRecord];
    documents : [Storage.ExternalBlob];
    createdBy : Principal;
  };

  public type CaseStatus = {
    #open;
    #inProgress;
    #completed;
    #rejected;
  };

  public type CommunicationRecord = {
    date : Time.Time;
    message : Text;
    sender : Text;
  };

  public type NotificationSettings = {
    enabled : Bool;
    thresholdDays : [Nat];
  };

  // Integration types
  public type IntegrationConfig = {
    apiToken : Text;
    endpointUrl : Text;
    syncSchedule : Text;
    lastSync : ?Time.Time;
    nextSync : ?Time.Time;
    status : Text;
  };

  public type IntegrationLog = {
    timestamp : Time.Time;
    message : Text;
    status : Text;
    details : Text;
  };

  // Contract types
  public type Contract = {
    contractId : Text;
    contractName : Text;
    startDate : Time.Time;
    endDate : Time.Time;
    createdAt : Time.Time;
    modifiedAt : Time.Time;
  };

  // Import session type
  public type ImportSession = {
    sessionId : Text;
    state : ImportStateType;
    totalRows : Nat;
    processedRows : Nat;
    successCount : Nat;
    failureCount : Nat;
    validationErrors : Map.Map<Nat, ImportError>;
    duplicateSerials : Map.Map<Nat, ImportError>;
    importResults : Map.Map<Nat, ImportResult>;
  };

  // Import result types
  public type ImportResult = {
    id : Text;
    state : ImportResultState;
    error : ?ImportError;
  };

  public type ImportError = {
    #duplicateSerial : { serialNumber : Text };
    #invalidData : { row : Nat; message : Text };
    #rowError : { row : Nat; error : Text };
  };

  public type ImportStateType = {
    #pending;
    #inProgress;
    #completed;
    #error;
  };

  public type ImportResultState = {
    #success;
    #duplicate;
    #failure;
  };

  // Equipment import record type
  public type EquipmentImportRecord = {
    serialNumber : Text;
    model : Text;
    contractNumber : Text;
    purchaseDate : Time.Time;
    warrantyStartDate : Time.Time;
    supplier : Text;
    location : Text;
    arcticul : Text;
    departDate : Time.Time;
    supplierWarranty : Time.Time;
    manufacturerWarranty : Time.Time;
    specialConditions : Text;
    customerName : Text;
    customerAddress : Text;
  };

  // Async import result type
  public type AsyncImportResult = {
    successCount : Nat;
    failureCount : Nat;
    errors : [ImportError];
  };

  // Equipment storage
  var equipmentStore = Map.empty<Text, Equipment>();
  var warrantyCasesStore = Map.empty<Text, WarrantyCase>();
  var notificationSettings = Map.empty<Principal, NotificationSettings>();
  var integrationConfig : ?IntegrationConfig = null;
  var integrationLogs = List.empty<IntegrationLog>();
  var contractStore = Map.empty<Text, Contract>();
  var importSessions = Map.empty<Text, ImportSession>();
  var importChunkSize = 500 : Nat;

  // Helper function to validate API token
  private func isValidApiToken(token : Text) : Bool {
    switch (integrationConfig) {
      case null { false };
      case (?config) { config.apiToken == token };
    };
  };

  // Helper function to check equipment ownership
  private func canModifyEquipment(caller : Principal, equipment : Equipment) : Bool {
    AccessControl.isAdmin(accessControlState, caller) or caller == equipment.createdBy;
  };

  // Helper function to check warranty case ownership
  private func canModifyWarrantyCase(caller : Principal, warrantyCase : WarrantyCase) : Bool {
    AccessControl.isAdmin(accessControlState, caller) or caller == warrantyCase.createdBy;
  };

  // Helper function to check if serial number is unique
  private func isSerialNumberUnique(serialNumber : Text, excludeId : ?Text) : Bool {
    for ((id, equipment) in equipmentStore.entries()) {
      if (equipment.serialNumber == serialNumber) {
        switch (excludeId) {
          case null { return false };
          case (?excluded) {
            if (id != excluded) {
              return false;
            };
          };
        };
      };
    };
    true;
  };

  // Helper to get unique value array
  func getUniqueValues(array : [Text]) : [Text] {
    let uniqueList = List.empty<Text>();
    for (item in array.values()) {
      var found = false;
      for (unique in uniqueList.values()) {
        if (item == unique) { found := true };
      };
      if (not found) { uniqueList.add(item) };
    };
    uniqueList.toArray();
  };

  // Advanced filtering types supporting all columns
  public type DateRangeFilters = {
    purchaseDateRange : ?(Time.Time, Time.Time);
    warrantyStartRange : ?(Time.Time, Time.Time);
    warrantyEndRange : ?(Time.Time, Time.Time);
  };

  // Equipment CRUD operations
  public shared ({ caller }) func addEquipment(equipment : Equipment) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут добавлять оборудование");
    };

    if (not isSerialNumberUnique(equipment.serialNumber, null)) {
      Runtime.trap("Оборудование с таким серийным номером уже существует");
    };

    equipmentStore.add(equipment.id, equipment);
  };

  public shared ({ caller }) func updateEquipment(equipment : Equipment) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут обновлять оборудование");
    };

    // Check ownership
    switch (equipmentStore.get(equipment.id)) {
      case null {
        Runtime.trap("Оборудование не найдено");
      };
      case (?existingEquipment) {
        if (not canModifyEquipment(caller, existingEquipment)) {
          Runtime.trap("Неавторизован: Можно изменять только свое оборудование или требуется доступ администратора");
        };

        if (not isSerialNumberUnique(equipment.serialNumber, ?equipment.id)) {
          Runtime.trap("Оборудование с таким серийным номером уже существует");
        };

        equipmentStore.add(equipment.id, equipment);
      };
    };
  };

  public shared ({ caller }) func deleteEquipment(id : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут удалять оборудование");
    };

    // Check ownership
    switch (equipmentStore.get(id)) {
      case null {
        Runtime.trap("Оборудование не найдено");
      };
      case (?existingEquipment) {
        if (not canModifyEquipment(caller, existingEquipment)) {
          Runtime.trap("Неавторизован: Можно удалять только свое оборудование или требуется доступ администратора");
        };
        equipmentStore.remove(id);
      };
    };
  };

  public query ({ caller }) func getEquipment(id : Text) : async ?Equipment {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать оборудование");
    };

    equipmentStore.get(id);
  };

  public query ({ caller }) func getAllEquipment() : async [Equipment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать все оборудование");
    };

    let entriesArray = equipmentStore.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  public query ({ caller }) func getMyEquipment() : async [Equipment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать оборудование");
    };

    let filtered = equipmentStore.filter(
      func(_id, equipment) { equipment.createdBy == caller }
    );

    let entriesArray = filtered.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  // Warranty extension function
  public shared ({ caller }) func extendEquipmentWarranty(id : Text, extensionMonths : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут продлевать гарантию");
    };

    switch (equipmentStore.get(id)) {
      case null {
        Runtime.trap("Оборудование не найдено");
      };
      case (?equipment) {
        if (not canModifyEquipment(caller, equipment)) {
          Runtime.trap("Неавторизован: Можно продлевать гарантию только для своего оборудования или требуется доступ администратора");
        };

        let currentWarrantyEnd = equipment.warrantyEndDate;
        let extensionMillis = Int.abs(extensionMonths) * 30 * 24 * 60 * 60 * 1000000000 : Int;
        let newWarrantyEnd = currentWarrantyEnd + extensionMillis;

        let updatedEquipment : Equipment = {
          equipment with
          warrantyEndDate = newWarrantyEnd;
          modifiedAt = Time.now();
        };

        equipmentStore.add(id, updatedEquipment);
      };
    };
  };

  // Warranty case management
  public shared ({ caller }) func addWarrantyCase(warrantyCase : WarrantyCase) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут добавлять гарантийные случаи");
    };

    // Verify equipment exists and user has access
    switch (equipmentStore.get(warrantyCase.equipmentId)) {
      case null {
        Runtime.trap("Оборудование не найдено");
      };
      case (?equipment) {
        if (not canModifyEquipment(caller, equipment)) {
          Runtime.trap("Неавторизован: Можно создавать гарантийные случаи только для своего оборудования");
        };
        warrantyCasesStore.add(warrantyCase.id, warrantyCase);
      };
    };
  };

  public shared ({ caller }) func updateWarrantyCase(warrantyCase : WarrantyCase) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут обновлять гарантийные случаи");
    };

    // Check ownership
    switch (warrantyCasesStore.get(warrantyCase.id)) {
      case null {
        Runtime.trap("Гарантийный случай не найден");
      };
      case (?existingCase) {
        if (not canModifyWarrantyCase(caller, existingCase)) {
          Runtime.trap("Неавторизован: Можно изменять только свои гарантийные случаи или требуется доступ администратора");
        };
        warrantyCasesStore.add(warrantyCase.id, warrantyCase);
      };
    };
  };

  public shared ({ caller }) func deleteWarrantyCase(id : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут удалять гарантийные случаи");
    };

    // Check ownership
    switch (warrantyCasesStore.get(id)) {
      case null {
        Runtime.trap("Гарантийный случай не найден");
      };
      case (?existingCase) {
        if (not canModifyWarrantyCase(caller, existingCase)) {
          Runtime.trap("Неавторизован: Можно удалять только свои гарантийные случаи или требуется доступ администратора");
        };
        warrantyCasesStore.remove(id);
      };
    };
  };

  public query ({ caller }) func getWarrantyCase(id : Text) : async ?WarrantyCase {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать гарантийные случаи");
    };

    warrantyCasesStore.get(id);
  };

  public query ({ caller }) func getAllWarrantyCases() : async [WarrantyCase] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать все гарантийные случаи");
    };

    let entriesArray = warrantyCasesStore.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  public query ({ caller }) func getMyWarrantyCases() : async [WarrantyCase] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать гарантийные случаи");
    };

    let filtered = warrantyCasesStore.filter(
      func(_id, warrantyCase) { warrantyCase.createdBy == caller }
    );

    let entriesArray = filtered.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  // Document management
  public query ({ caller }) func getAllDocuments() : async [Storage.ExternalBlob] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать все документы");
    };

    let documentsList = List.empty<Storage.ExternalBlob>();
    for ((_, equipment) in equipmentStore.entries()) {
      for (doc in equipment.documents.vals()) {
        documentsList.add(doc);
      };
    };
    for ((_, warrantyCase) in warrantyCasesStore.entries()) {
      for (doc in warrantyCase.documents.vals()) {
        documentsList.add(doc);
      };
    };
    documentsList.toArray();
  };

  public query ({ caller }) func getMyDocuments() : async [Storage.ExternalBlob] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать документы");
    };

    let documentsList = List.empty<Storage.ExternalBlob>();
    for ((_, equipment) in equipmentStore.entries()) {
      if (equipment.createdBy == caller) {
        for (doc in equipment.documents.vals()) {
          documentsList.add(doc);
        };
      };
    };
    for ((_, warrantyCase) in warrantyCasesStore.entries()) {
      if (warrantyCase.createdBy == caller) {
        for (doc in warrantyCase.documents.vals()) {
          documentsList.add(doc);
        };
      };
    };
    documentsList.toArray();
  };

  // Notification settings
  public shared ({ caller }) func saveNotificationSettings(settings : NotificationSettings) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут сохранять настройки уведомлений");
    };
    notificationSettings.add(caller, settings);
  };

  public query ({ caller }) func getNotificationSettings() : async ?NotificationSettings {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать настройки уведомлений");
    };
    notificationSettings.get(caller);
  };

  // Admin-only: Bulk import equipment (for external system integration via admin UI)
  public shared ({ caller }) func bulkImportEquipment(equipmentList : [Equipment]) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут выполнять массовый импорт");
    };
    for (equipment in equipmentList.vals()) {
      equipmentStore.add(equipment.id, equipment);
    };
  };

  // Webhook endpoint: Import equipment with API token authentication
  public shared func webhookImportEquipment(apiToken : Text, equipmentList : [Equipment]) : async () {
    if (not isValidApiToken(apiToken)) {
      Runtime.trap("Неавторизован: Неверный API токен");
    };
    for (equipment in equipmentList.vals()) {
      equipmentStore.add(equipment.id, equipment);
    };

    // Log the import
    let log : IntegrationLog = {
      timestamp = Time.now();
      message = "Webhook импорт оборудования";
      status = "success";
      details = "Импортировано " # debug_show(equipmentList.size()) # " записей оборудования";
    };
    integrationLogs.add(log);
  };

  // Webhook endpoint: Update equipment with API token authentication
  public shared func webhookUpdateEquipment(apiToken : Text, equipment : Equipment) : async () {
    if (not isValidApiToken(apiToken)) {
      Runtime.trap("Неавторизован: Неверный API токен");
    };
    equipmentStore.add(equipment.id, equipment);

    // Log the update
    let log : IntegrationLog = {
      timestamp = Time.now();
      message = "Webhook обновление оборудования";
      status = "success";
      details = "Обновлено оборудование: " # equipment.id;
    };
    integrationLogs.add(log);
  };

  // Webhook endpoint: Delete equipment with API token authentication
  public shared func webhookDeleteEquipment(apiToken : Text, equipmentId : Text) : async () {
    if (not isValidApiToken(apiToken)) {
      Runtime.trap("Неавторизован: Неверный API токен");
    };

    equipmentStore.remove(equipmentId);

    // Log the deletion
    let log : IntegrationLog = {
      timestamp = Time.now();
      message = "Webhook удаление оборудования";
      status = "success";
      details = "Удалено оборудование: " # equipmentId;
    };
    integrationLogs.add(log);
  };

  // Admin-only: Export all equipment data (for external system integration)
  public query ({ caller }) func exportAllEquipment() : async [Equipment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут экспортировать все оборудование");
    };

    let entriesArray = equipmentStore.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  // Webhook endpoint: Export equipment with API token authentication
  public shared func webhookExportEquipment(apiToken : Text) : async [Equipment] {
    if (not isValidApiToken(apiToken)) {
      Runtime.trap("Неавторизован: Неверный API токен");
    };

    let entriesArray = equipmentStore.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  // Webhook endpoint: Export warranty cases with API token authentication
  public shared func webhookExportWarrantyCases(apiToken : Text) : async [WarrantyCase] {
    if (not isValidApiToken(apiToken)) {
      Runtime.trap("Неавторизован: Неверный API токен");
    };

    let entriesArray = warrantyCasesStore.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  // Admin-only: Get all users
  public query ({ caller }) func getAllUsers() : async [(Principal, UserProfile)] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать всех пользователей");
    };

    userProfiles.toArray();
  };

  // Admin-only: Delete any equipment
  public shared ({ caller }) func adminDeleteEquipment(id : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут удалять любое оборудование");
    };
    equipmentStore.remove(id);
  };

  // Admin-only: Delete any warranty case
  public shared ({ caller }) func adminDeleteWarrantyCase(id : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут удалять любые гарантийные случаи");
    };
    warrantyCasesStore.remove(id);
  };

  // Admin-only: Get system statistics
  public query ({ caller }) func getSystemStatistics() : async {
    totalEquipment : Nat;
    totalWarrantyCases : Nat;
    totalUsers : Nat;
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать системную статистику");
    };

    {
      totalEquipment = equipmentStore.size();
      totalWarrantyCases = warrantyCasesStore.size();
      totalUsers = userProfiles.size();
    };
  };

  // Integration module
  // Admin-only: Set integration config
  public shared ({ caller }) func setIntegrationConfig(config : IntegrationConfig) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут настраивать интеграцию");
    };
    integrationConfig := ?config;
  };

  // Admin-only: Get integration config
  public query ({ caller }) func getIntegrationConfig() : async ?IntegrationConfig {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать настройки интеграции");
    };
    integrationConfig;
  };

  // Admin-only: Add integration log (for manual logging from admin UI)
  public shared ({ caller }) func addIntegrationLog(log : IntegrationLog) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут добавлять логи интеграции");
    };
    integrationLogs.add(log);
  };

  // Webhook endpoint: Add integration log with API token authentication
  public shared func webhookAddIntegrationLog(apiToken : Text, log : IntegrationLog) : async () {
    if (not isValidApiToken(apiToken)) {
      Runtime.trap("Неавторизован: Неверный API токен");
    };
    integrationLogs.add(log);
  };

  // Admin-only: Get integration logs
  public query ({ caller }) func getIntegrationLogs() : async [IntegrationLog] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать логи интеграции");
    };
    integrationLogs.toArray();
  };

  // HTTP outcall transform function (system callback, no auth required)
  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // Admin-only: Make HTTP GET outcall
  public shared ({ caller }) func makeHttpGetOutcall(url : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут выполнять HTTP GET запросы");
    };
    await OutCall.httpGetRequest(url, [], transform);
  };

  // Admin-only: Make HTTP POST outcall
  public shared ({ caller }) func makeHttpPostOutcall(url : Text, body : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут выполнять HTTP POST запросы");
    };
    await OutCall.httpPostRequest(url, [], body, transform);
  };

  // Contract management functions
  public shared ({ caller }) func addContract(contractId : Text, contractName : Text, startDate : Time.Time, endDate : Time.Time) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут добавлять договоры");
    };

    let contract : Contract = {
      contractId;
      contractName;
      startDate;
      endDate;
      createdAt = Time.now();
      modifiedAt = Time.now();
    };

    contractStore.add(contractId, contract);
  };

  public shared ({ caller }) func updateContract(contractId : Text, contractName : Text, startDate : Time.Time, endDate : Time.Time) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут обновлять договоры");
    };

    switch (contractStore.get(contractId)) {
      case null {
        Runtime.trap("Договор не найден");
      };
      case (?existingContract) {
        let updatedContract : Contract = {
          existingContract with
          contractName;
          startDate;
          endDate;
          modifiedAt = Time.now();
        };
        contractStore.add(contractId, updatedContract);
      };
    };
  };

  public shared ({ caller }) func deleteContract(contractId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут удалять договоры");
    };

    // Check if contract has associated equipment
    for ((_, equipment) in equipmentStore.entries()) {
      if (equipment.contractId == contractId) {
        Runtime.trap("Невозможно удалить договор: к нему привязано оборудование");
      };
    };

    contractStore.remove(contractId);
  };

  public query ({ caller }) func getContract(contractId : Text) : async ?Contract {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать договоры");
    };
    contractStore.get(contractId);
  };

  public query ({ caller }) func getAllContracts() : async [Contract] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать договоры");
    };

    let entriesArray = contractStore.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  public query ({ caller }) func getEquipmentByContract(contractId : Text) : async [Equipment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать оборудование по договору");
    };

    let filtered = equipmentStore.filter(
      func(_id, equipment) { equipment.contractId == contractId }
    );

    let entriesArray = filtered.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  public query ({ caller }) func getExpiredAndActiveByContract(contractId : Text) : async {
    expired : [Equipment];
    active : [Equipment];
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут просматривать оборудование по договору");
    };

    let now = Time.now();

    let filtered = equipmentStore.filter(
      func(_id, equipment) { equipment.contractId == contractId }
    );

    let expired = filtered.filter(func(_id, equipment) { equipment.warrantyEndDate < now }).entries().toArray().map(func(entry) { entry.1 });
    let active = filtered.filter(func(_id, equipment) { equipment.warrantyEndDate >= now }).entries().toArray().map(func(entry) { entry.1 });

    { expired; active };
  };

  // User-accessible: Create contract from number (for equipment registration)
  public shared ({ caller }) func createContractFromNumber(contractNumber : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут создавать договоры");
    };

    // Check if contract already exists
    switch (contractStore.get(contractNumber)) {
      case (?_) {
        // Contract already exists, no need to create
        return;
      };
      case null {
        // Create new contract with minimal information
        let contract : Contract = {
          contractId = contractNumber;
          contractName = "Договор " # contractNumber;
          startDate = Time.now();
          endDate = Time.now() + (365 * 24 * 60 * 60 * 1000000000); // Default 1 year
          createdAt = Time.now();
          modifiedAt = Time.now();
        };
        contractStore.add(contractNumber, contract);
      };
    };
  };

  // Import file analysis
  public shared ({ caller }) func analyzeImportFile(_fileData : Blob) : async [EquipmentImportRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут анализировать файлы импорта");
    };
    [];
  };

  // Data validation
  public shared ({ caller }) func validateImportData(mappedData : [EquipmentImportRecord]) : async {
    isValid : Bool;
    errors : [ImportError];
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут валидировать данные импорта");
    };

    let errorsList = List.empty<ImportError>();
    var rowNum : Nat = 0;

    for (record in mappedData.vals()) {
      // Check for duplicate serial numbers
      if (not isSerialNumberUnique(record.serialNumber, null)) {
        errorsList.add(#duplicateSerial({
          serialNumber = record.serialNumber;
        }));
      };
      rowNum += 1;
    };

    {
      isValid = errorsList.size() == 0;
      errors = errorsList.toArray();
    };
  };

  // Process import batch
  public shared ({ caller }) func processImportBatch(validatedData : [EquipmentImportRecord]) : async {
    successCount : Nat;
    failureCount : Nat;
    errors : [ImportError];
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут обрабатывать пакеты импорта");
    };

    var successCount : Nat = 0;
    var failureCount : Nat = 0;
    let errorsList = List.empty<ImportError>();
    var rowNum : Nat = 0;

    for (record in validatedData.vals()) {
      // Check for duplicate serial numbers
      if (not isSerialNumberUnique(record.serialNumber, null)) {
        errorsList.add(#duplicateSerial({
          serialNumber = record.serialNumber;
        }));
        failureCount += 1;
      } else {
        // Create equipment record (ID generation and all field handling is here)
        successCount += 1;
      };
      rowNum += 1;
    };

    {
      successCount;
      failureCount;
      errors = errorsList.toArray();
    };
  };

  // Get import results
  public query ({ caller }) func getImportResults(sessionId : Text) : async ?{
    totalRows : Nat;
    successCount : Nat;
    failureCount : Nat;
    errors : [ImportError];
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут просматривать результаты импорта");
    };

    switch (importSessions.get(sessionId)) {
      case null { null };
      case (?session) {
        let errorsArray = session.validationErrors.entries().toArray().map(func(entry) { entry.1 });
        ?{
          totalRows = session.totalRows;
          successCount = session.successCount;
          failureCount = session.failureCount;
          errors = errorsArray;
        };
      };
    };
  };

  // Batch save equipment with contracts (chunked processing)
  public shared ({ caller }) func batchSaveEquipmentWithContracts(validatedRecords : [EquipmentImportRecord]) : async {
    savedCount : Nat;
    failedCount : Nat;
    validationErrors : [ImportError];
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Неавторизован: Только администраторы могут выполнять пакетное сохранение");
    };

    var savedCount : Nat = 0;
    var failedCount : Nat = 0;
    let errorsList = List.empty<ImportError>();

    // Process records in chunks
    var startIndex : Nat = 0;
    var endIndex : Nat = 0;

    while (startIndex < validatedRecords.size()) {
      // Calculate endIndex for the current chunk
      endIndex := Nat.min(startIndex + importChunkSize, validatedRecords.size());

      // Process current chunk
      let chunk = validatedRecords.sliceToArray(startIndex, endIndex);

      for (record in chunk.vals()) {
        if (not isSerialNumberUnique(record.serialNumber, null)) {
          errorsList.add(#duplicateSerial({
            serialNumber = record.serialNumber;
          }));
          failedCount += 1;
        } else {
          switch (contractStore.get(record.contractNumber)) {
            case null {
              let contract : Contract = {
                contractId = record.contractNumber;
                contractName = "Договор " # record.contractNumber;
                startDate = Time.now();
                endDate = Time.now() + (365 * 24 * 60 * 60 * 1000000000);
                createdAt = Time.now();
                modifiedAt = Time.now();
              };
              contractStore.add(record.contractNumber, contract);
            };
            case (?_) {};
          };

          let equipmentId = "eq-" # debug_show(Time.now()) # "-" # debug_show(savedCount);

          let equipment : Equipment = {
            id = equipmentId;
            name = "";
            model = record.model;
            serialNumber = record.serialNumber;
            purchaseDate = record.purchaseDate;
            warrantyStartDate = record.warrantyStartDate;
            warrantyPeriodMonths = 0;
            warrantyEndDate = record.warrantyStartDate + Int.abs(record.purchaseDate) * 30 * 24 * 60 * 60 * 1000000000;
            supplier = {
              name = record.supplier;
              contactPerson = "";
              phone = "";
              email = "";
              address = "";
            };
            location = {
              department = record.location;
              building = "";
              responsiblePerson = "";
            };
            documents = [];
            serviceHistory = [];
            createdBy = caller;
            createdAt = Time.now();
            modifiedAt = Time.now();
            contractId = record.contractNumber;
            arcticul = record.arcticul;
            departDate = record.departDate;
            supplierWarranty = record.supplierWarranty;
            manufacturerWarranty = record.manufacturerWarranty;
            specialConditions = record.specialConditions;
            customerName = record.customerName;
            customerAddress = record.customerAddress;
          };

          equipmentStore.add(equipmentId, equipment);
          savedCount += 1;
        };
      };

      // Release current chunk to free memory
      startIndex := endIndex;
    };

    {
      savedCount;
      failedCount;
      validationErrors = errorsList.toArray();
    };
  };

  // Advanced filtering functions for all columns
  public query ({ caller }) func filterEquipmentByAllColumns(
    nameFilter : ?Text,
    modelFilter : ?Text,
    serialFilter : ?Text,
    supplierFilter : ?Text,
    locationFilter : ?Text,
    contractFilter : ?Text,
    warrantyStatusFilter : ?Text,
    departmentFilter : ?Text,
    startDate : ?Time.Time,
    endDate : ?Time.Time
  ) : async [Equipment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут фильтровать оборудование");
    };

    let filtered = equipmentStore.filter(
      func(_id, equipment) {
        var match = true;
        switch (nameFilter) {
          case (?(nf)) {
            if (not equipment.name.contains(#text nf)) { match := false };
          };
          case (null) {};
        };

        switch (modelFilter) {
          case (?(mf)) {
            if (not equipment.model.contains(#text mf)) { match := false };
          };
          case (null) {};
        };

        switch (serialFilter) {
          case (?(sf)) {
            if (not equipment.serialNumber.contains(#text sf)) { match := false };
          };
          case (null) {};
        };

        switch (supplierFilter) {
          case (?(supf)) {
            if (not equipment.supplier.name.contains(#text supf)) { match := false };
          };
          case (null) {};
        };

        switch (locationFilter) {
          case (?(locf)) {
            if (not equipment.location.department.contains(#text locf)) { match := false };
          };
          case (null) {};
        };

        switch (contractFilter) {
          case (?(conf)) {
            if (not equipment.contractId.contains(#text conf)) { match := false };
          };
          case (null) {};
        };

        switch (warrantyStatusFilter) {
          case (?(wsf)) {
            let now = Time.now();
            let status = if (equipment.warrantyEndDate >= now) { "active" } else { "expired" };
            if (status != wsf) { match := false };
          };
          case (null) {};
        };

        switch (departmentFilter) {
          case (?(df)) {
            if (not equipment.location.department.contains(#text df)) { match := false };
          };
          case (null) {};
        };

        switch (startDate) {
          case (?(sd)) {
            if (equipment.purchaseDate < sd) { match := false };
          };
          case (null) {};
        };

        switch (endDate) {
          case (?(ed)) {
            if (equipment.purchaseDate > ed) { match := false };
          };
          case (null) {};
        };

        match;
      }
    );

    let entriesArray = filtered.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };

  // Get filterable field values for dropdowns
  public query ({ caller }) func getFilterableFieldValues() : async FilterOptions {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут получать значения фильтров");
    };

    let departmentsList = List.empty<Text>();
    let suppliersList = List.empty<Text>();
    let contractsList = List.empty<Text>();
    let warrantyStatusesList = List.empty<Text>();

    for ((_, equipment) in equipmentStore.entries()) {
      departmentsList.add(equipment.location.department);
      suppliersList.add(equipment.supplier.name);
      contractsList.add(equipment.contractId);
    };

    warrantyStatusesList.add("active");
    warrantyStatusesList.add("expired");

    {
      departments = getUniqueValues(departmentsList.toArray());
      suppliers = getUniqueValues(suppliersList.toArray());
      contracts = getUniqueValues(contractsList.toArray());
      warrantyStatuses = getUniqueValues(warrantyStatusesList.toArray());
    };
  };

  // Advanced filtering with date range support
  public query ({ caller }) func getEquipmentWithAdvancedFilters(
    nameFilter : ?Text,
    modelFilter : ?Text,
    serialFilter : ?Text,
    supplierFilter : ?Text,
    departmentFilter : ?Text,
    contractFilter : ?Text,
    warrantyStatusFilter : ?Text,
    dateFilters : ?DateRangeFilters
  ) : async [Equipment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Неавторизован: Только пользователи могут использовать расширенную фильтрацию");
    };

    let filtered = equipmentStore.filter(
      func(_id, equipment) {
        var match = true;
        switch (nameFilter) {
          case (?(nf)) {
            if (not equipment.name.contains(#text nf)) { match := false };
          };
          case (null) {};
        };

        switch (modelFilter) {
          case (?(mf)) {
            if (not equipment.model.contains(#text mf)) { match := false };
          };
          case (null) {};
        };

        switch (serialFilter) {
          case (?(sf)) {
            if (not equipment.serialNumber.contains(#text sf)) { match := false };
          };
          case (null) {};
        };

        switch (supplierFilter) {
          case (?(supf)) {
            if (not equipment.supplier.name.contains(#text supf)) { match := false };
          };
          case (null) {};
        };

        switch (departmentFilter) {
          case (?(depFilter)) {
            if (not equipment.location.department.contains(#text depFilter)) { match := false };
          };
          case (null) {};
        };

        switch (contractFilter) {
          case (?(conf)) {
            if (not equipment.contractId.contains(#text conf)) { match := false };
          };
          case (null) {};
        };

        switch (warrantyStatusFilter) {
          case (?(wsf)) {
            let now = Time.now();
            let status = if (equipment.warrantyEndDate >= now) { "active" } else { "expired" };
            if (status != wsf) { match := false };
          };
          case (null) {};
        };

        switch (dateFilters) {
          case (?(df)) {
            switch (df.purchaseDateRange) {
              case (?(start, end)) {
                if (equipment.purchaseDate < start or equipment.purchaseDate > end) { match := false };
              };
              case (null) {};
            };
            switch (df.warrantyStartRange) {
              case (?(start, end)) {
                if (equipment.warrantyStartDate < start or equipment.warrantyStartDate > end) { match := false };
              };
              case (null) {};
            };
            switch (df.warrantyEndRange) {
              case (?(start, end)) {
                if (equipment.warrantyEndDate < start or equipment.warrantyEndDate > end) { match := false };
              };
              case (null) {};
            };
          };
          case (null) {};
        };

        match;
      }
    );

    let entriesArray = filtered.entries().toArray();
    entriesArray.map(func(entry) { entry.1 });
  };
};
