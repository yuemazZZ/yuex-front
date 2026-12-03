/// <reference types="vite/client" />

declare module '*.vue' {
    import type {DefineComponent} from 'vue';
    const component: DefineComponent<object, object, unknown>;
  export default component;
}

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string;
  readonly VITE_APP_BASE_API: string;
  readonly VITE_APP_CONTEXT_PATH: string;
  readonly VITE_APP_PORT: string;
  readonly VITE_APP_CLIENT_ID: string;
  readonly VITE_APP_ENCRYPT: string;
  readonly VITE_APP_ENCRYPT_ALGORITHM: 'RSA' | 'SM2';
  readonly VITE_APP_RSA_PUBLIC_KEY: string;
  readonly VITE_APP_RSA_PRIVATE_KEY: string;
  readonly VITE_APP_SM2_PUBLIC_KEY: string;
  readonly VITE_APP_SM2_PRIVATE_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
