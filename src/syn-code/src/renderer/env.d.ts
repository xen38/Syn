import type { ElectronNative } from "../preload/types"

declare global {
  interface ImportMetaEnv {
    readonly SYN_CODE_TEST_ONBOARDING: boolean
  }

  interface Window {
    electron: ElectronNative
  }
}
