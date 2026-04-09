/**
 * UI Diagnostics utility for tracking last-known UI state
 * Used by ErrorBoundary to provide actionable context for runtime errors
 * Does NOT store sensitive data (API tokens, file contents, row data, etc.)
 */

interface UIContext {
  page: string;
  route: string;
  timestamp: number;
  // Integrations-specific state
  importStep?: "idle" | "importPicker" | "preview" | "processing" | "results";
  hasFile?: boolean;
  isProcessing?: boolean;
  // Equipment-specific state
  activeDialog?: "none" | "add" | "edit" | "extend" | "import";
  contractMode?: "select" | "manual";
  filtersOpen?: boolean;
}

class UIDiagnostics {
  private context: UIContext = {
    page: "unknown",
    route: window.location.hash || "/",
    timestamp: Date.now(),
  };

  updateContext(updates: Partial<UIContext>): void {
    this.context = {
      ...this.context,
      ...updates,
      timestamp: Date.now(),
    };
  }

  getContext(): Readonly<UIContext> {
    return { ...this.context };
  }

  reset(): void {
    this.context = {
      page: "unknown",
      route: window.location.hash || "/",
      timestamp: Date.now(),
    };
  }
}

export const uiDiagnostics = new UIDiagnostics();
export type { UIContext };
