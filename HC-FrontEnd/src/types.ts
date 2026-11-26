export type FigureKind = "wetting" | "comparison";

export interface Settings {
  language: "zh-CN" | "en-US" | "system";
  theme: "system" | "light" | "dark";
  reduce_motion: boolean;
  method: "auto" | "hsv" | "binary";
  lower_hsv: number[];
  upper_hsv: number[];
  resolution_width: number;
  resolution_height: number;
  soil_width_cm: number;
  soil_height_cm: number;
  planned_wetting_depth_cm: number;
  start_depth_cm: number;
  matrix_threshold: number;
  depth_threshold: number;
  denoise_enabled: boolean;
  denoise_method: "bilateral" | "median" | "nlm";
  bilateral_diameter: number;
  bilateral_sigma_color: number;
  bilateral_sigma_space: number;
  median_kernel: number;
  nlm_h: number;
  nlm_h_color: number;
  nlm_template_window: number;
  nlm_search_window: number;
  blur_kernel?: number;
  clusters: number;
  enable_clustering: boolean;
  export_include_original: boolean;
}

export interface Analysis {
  effective_method?: "hsv" | "binary";
  id: string;
  name: string;
  label?: string;
  created_at: string;
  status: "queued" | "running" | "completed" | "failed";
  stage: string;
  error?: string;
  settings?: Settings;
  metrics?: Record<string, number | null>;
  root_zone?: {
    status: "ok" | "zero_staining" | "insufficient_depth";
    root_depth_cm: number;
    total_depth_cm: number;
    total_scope?: "full_profile";
  };
  profile?: { depth_cm: number; ratio: number }[];
  colors?: Record<string, { color: string; ratio: number; area_cm2: number }[]>;
  source_size?: number[];
}

export interface Bootstrap {
  version: string;
  platform: string;
  data_dir: string;
  configuration_error: string;
  settings: Settings;
  defaults: Settings;
}

declare global {
  interface Window {
    hydrocalc?: {
      exportFigure: (
        data: string,
        kind?: FigureKind,
      ) => Promise<{ saved?: boolean; cancelled?: boolean }>;
      exportBatch: (
        ids: string[],
      ) => Promise<{ saved?: boolean; cancelled?: boolean }>;
      exportArtifact: (
        id: string,
        kind: string,
      ) => Promise<{ saved?: boolean; cancelled?: boolean }>;
      openDataDirectory: () => Promise<void>;
      setTheme: (theme: string) => Promise<void>;
      setLanguage: (language: string) => Promise<void>;
    };
  }
}

export interface BatchItem {
  key: number;
  file: File;
  status:
    | "waiting"
    | "uploading"
    | "queued"
    | "running"
    | "completed"
    | "failed"
    | "cancelled";
  id?: string;
  stage?: string;
  error?: string;
  metrics?: Record<string, number | null>;
}
