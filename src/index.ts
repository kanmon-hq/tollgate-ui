import { createKanmonElement } from '@kanmon-hq/kanmon-ui'
import TollgateConsoleSFC from './components/TollgateConsole.ce.vue'
import { TollgateApiClient } from './api/client'
import type {
  TollgateKey,
  KeyStatus,
  CreateKeyInput,
  CreateKeyOutput,
  UpdateKeyInput,
  RotateKeyOutput,
  VerifyKeyResult,
  TenantOption,
  TollgateConfig,
  ScopeItem,
  PathRule
} from './types'

const { Element: TollgateConsoleElement, register: registerTollgateUI } = createKanmonElement(TollgateConsoleSFC, {
  defaultTagName: 'tollgate-console',
  styleAttr: 'data-tollgate-ui-properties'
})

export {
  TollgateConsoleElement,
  registerTollgateUI,
  TollgateConsoleSFC,
  TollgateApiClient
}

export type {
  TollgateKey,
  KeyStatus,
  CreateKeyInput,
  CreateKeyOutput,
  UpdateKeyInput,
  RotateKeyOutput,
  VerifyKeyResult,
  TenantOption,
  TollgateConfig,
  ScopeItem,
  PathRule
}

export default registerTollgateUI
