import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { botHostTarget } from '@/lib/bot-hosts'
import { refreshBotHost } from '@/lib/bot-host-refresh'
import { stampBotHost } from '@/lib/bot-catalog-snapshot'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { watchBotOpenIntent } from '@/components/bots/bot-open-intent'
import type { Bot } from '../../../../../shared/bot-types'
import { getRepoExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../../shared/repository/repo-types'

let latestOpen = 0

export async function openResearchAssistant(repo: Repo): Promise<boolean> {
  const intent = watchBotOpenIntent()
  const request = ++latestOpen
  const superseded = (): boolean => request !== latestOpen || intent.moved()
  try {
    const hostId = getRepoExecutionHostId(repo)
    const target = botHostTarget(hostId)
    const { bot, sessionId } = await callRuntimeRpc<{ bot: Bot; sessionId: string }>(
      target,
      'repo.openResearchAssistant',
      { repoId: repo.id },
      { timeoutMs: 60_000, wake: true }
    )
    if (superseded()) {
      return false
    }
    await Promise.all([
      refreshBotHost(hostId).catch(() => undefined),
      useAppStore
        .getState()
        .fetchFolderWorkspaces({ runtimeEnvironmentId: runtimeTargetEnvironmentId(target) })
    ])
    const { openBotChatTab } = await import('@/components/bots/bot-session-open')
    return superseded()
      ? false
      : await openBotChatTab(stampBotHost(hostId, bot), sessionId, { ...intent, moved: superseded })
  } catch (error) {
    if (!superseded()) {
      toast.error(
        translate('research.assistantOpenFailed', 'Could not open the research assistant.'),
        {
          description: error instanceof Error ? error.message : String(error)
        }
      )
    }
    return false
  } finally {
    intent.stop()
  }
}
