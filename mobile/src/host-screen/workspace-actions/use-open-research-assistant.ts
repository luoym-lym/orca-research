import { useCallback, useEffect, useRef } from 'react'
import { usePathname } from 'expo-router'
import * as z from 'zod'
import { chatPaneKey } from '../../../../src/shared/agent-session/view/chat-pane-address'
import { folderWorkspaceKey } from '../../../../src/shared/workspace/identity/workspace-scope'
import type { ExecutionHostId } from '../../../../src/shared/execution-host/execution-host'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
import { useOpenMobileSession } from '../../session/use-open-mobile-session'
import { bindDeferredRpcOperation, defineRpcOperation } from '../../transport/rpc/rpc-operation'
import { rpcResultVariant } from '../../transport/rpc/rpc-operation-result-reader'
import type { RpcClient } from '../../transport/rpc/rpc-client-contract'
import {
  rpcClientForExecutionHost,
  workspaceRouteExecutionHost
} from '../../worktree/execution-hosts/execution-host-scoped-rpc-client'

const openResearchAssistant = bindDeferredRpcOperation(
  defineRpcOperation({
    name: 'repo.openResearchAssistant',
    method: 'repo.openResearchAssistant',
    acceptance: 'require-result-or-throw-message',
    barrier: 'after-caller-barrier',
    read: rpcResultVariant(
      'research-assistant',
      z.object({
        bot: z.object({ name: z.string(), folderWorkspaceId: z.string() }),
        sessionId: z.string()
      })
    )
  })
)

export function useOpenResearchAssistant({
  client,
  hostCapabilities,
  hostId,
  onError
}: {
  client: RpcClient | null
  hostCapabilities: readonly string[]
  hostId: string | undefined
  onError: (message: string) => void
}) {
  const t = useMobileTranslation()
  const pathname = usePathname()
  const openMobileSession = useOpenMobileSession()
  const revision = useRef(0)
  useEffect(
    () => () => {
      revision.current++
    },
    [pathname]
  )

  return useCallback(
    async (repoId: string, executionHost?: ExecutionHostId) => {
      if (!client || !hostId) {
        return
      }
      const target = rpcClientForExecutionHost(client, hostCapabilities, executionHost)
      const routeHost = workspaceRouteExecutionHost(client, hostCapabilities, executionHost)
      if (!target || routeHost === null) {
        return
      }
      const request = ++revision.current
      try {
        const { bot, sessionId } = openResearchAssistant.interpret(
          await openResearchAssistant.request(target, { repoId }, { timeoutMs: 60_000 })
        )
        if (request === revision.current) {
          openMobileSession({
            hostId,
            worktreeId: folderWorkspaceKey(bot.folderWorkspaceId),
            paneKey: chatPaneKey(sessionId),
            name: bot.name,
            ...(routeHost ? { executionHost: routeHost } : {})
          })
        }
      } catch (error) {
        if (request === revision.current) {
          onError(
            error instanceof Error
              ? error.message
              : t('projectAdmission.assistantOpenFailed', 'Could not open the research assistant.')
          )
        }
      }
    },
    [client, hostCapabilities, hostId, onError, openMobileSession, t]
  )
}
