/**
 * Utility functions to ensure Select components receive safe, non-empty option values
 * Prevents rendering errors with shadcn-ui Select when backend data contains empty strings
 */

export interface SafeSelectOption {
  value: string;
  label: string;
}

// Common sentinel values used across the application
export const SENTINEL_ALL = "__all__";
export const SENTINEL_NONE = "__none__";
export const SENTINEL_EMPTY = "__empty__";

/**
 * Sanitizes a single option value to ensure it's safe for Select usage
 * @param value - The raw value from backend
 * @param fallback - Fallback value if input is invalid (default: SENTINEL_EMPTY)
 * @returns A safe, non-empty string value
 */
export function sanitizeSelectValue(
  value: string | null | undefined,
  fallback: string = SENTINEL_EMPTY,
): string {
  if (!value || typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Filters and sanitizes an array of option strings for Select usage
 * Removes empty, null, undefined, and whitespace-only values
 * @param options - Array of raw option strings
 * @param allowEmpty - Whether to include a placeholder option (default: true)
 * @param emptyLabel - Label for the empty/placeholder option
 * @param emptyValue - Value for the empty/placeholder option (default: SENTINEL_ALL)
 * @returns Array of safe SelectOption objects
 */
export function sanitizeSelectOptions(
  options: (string | null | undefined)[] | undefined,
  allowEmpty = true,
  emptyLabel = "Select an option",
  emptyValue: string = SENTINEL_ALL,
): SafeSelectOption[] {
  const safeOptions: SafeSelectOption[] = [];

  if (allowEmpty) {
    safeOptions.push({ value: emptyValue, label: emptyLabel });
  }

  if (!options || !Array.isArray(options)) {
    return safeOptions;
  }

  // Filter out invalid values and create safe options
  const validOptions = options
    .filter((opt): opt is string => {
      if (!opt || typeof opt !== "string") return false;
      const trimmed = opt.trim();
      // Reject empty strings and whitespace-only strings
      return trimmed.length > 0;
    })
    .map((opt) => opt.trim());

  // Remove duplicates
  const uniqueOptions = Array.from(new Set(validOptions));

  // Sort alphabetically
  uniqueOptions.sort((a, b) => a.localeCompare(b, "ru"));

  for (const opt of uniqueOptions) {
    safeOptions.push({ value: opt, label: opt });
  }

  return safeOptions;
}

/**
 * Ensures a selected value is valid within the available options
 * @param selectedValue - The currently selected value
 * @param availableOptions - Array of available option values (including sentinels)
 * @param defaultValue - Default value if selected is invalid
 * @returns A valid option value
 */
export function ensureValidSelection(
  selectedValue: string | null | undefined,
  availableOptions: string[],
  defaultValue: string = SENTINEL_ALL,
): string {
  if (!selectedValue) return defaultValue;

  const sanitized = sanitizeSelectValue(selectedValue, defaultValue);

  // Check if the value exists in available options
  if (availableOptions.includes(sanitized)) {
    return sanitized;
  }

  return defaultValue;
}

/**
 * Normalizes backend filter options by removing empty/invalid values
 * @param filterOptions - Raw filter options from backend
 * @returns Sanitized filter options with guaranteed non-empty arrays
 */
export function normalizeFilterOptions(
  filterOptions:
    | {
        departments?: string[];
        suppliers?: string[];
        contracts?: string[];
        warrantyStatuses?: string[];
      }
    | undefined,
): {
  departments: string[];
  suppliers: string[];
  contracts: string[];
  warrantyStatuses: string[];
} {
  const sanitize = (arr: string[] | undefined): string[] => {
    if (!arr || !Array.isArray(arr)) return [];
    return arr
      .filter(
        (item) => item && typeof item === "string" && item.trim().length > 0,
      )
      .map((item) => item.trim());
  };

  return {
    departments: sanitize(filterOptions?.departments),
    suppliers: sanitize(filterOptions?.suppliers),
    contracts: sanitize(filterOptions?.contracts),
    warrantyStatuses: sanitize(filterOptions?.warrantyStatuses),
  };
}
