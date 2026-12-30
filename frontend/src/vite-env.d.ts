/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_RIVE_LOGO_SRC?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
