import { useState } from 'react'
import { useNewBotAgentMenu } from '@/components/bots/use-bot-agent-choices'
import { agentMenuRowSupportsChat } from '../../../../../../shared/agent-launch/picker/agent-launch-picker-rows'
import { isBotAgent, type BotAgent } from '../../../../../../shared/bot-types'
import { newBotAgent } from '../../../../../../shared/bots/bot-agent-choices'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

export function useResearchAssistantAgentMenu(hostId: ExecutionHostId, open: boolean) {
  const { model, choices, defaultAgent } = useNewBotAgentMenu(hostId, open)
  const [picked, setPicked] = useState<{ hostId: ExecutionHostId; agent: BotAgent }>()
  const current = picked?.hostId === hostId ? picked.agent : undefined
  const agent =
    current ?? (model.state === 'settled' ? newBotAgent(choices, defaultAgent) : undefined)
  return {
    model:
      model.state === 'settled'
        ? {
            ...model,
            rows: model.rows.flatMap((row) => {
              if (
                !isBotAgent(row.agent) ||
                !choices.includes(row.agent) ||
                !agentMenuRowSupportsChat(row)
              ) {
                return []
              }
              return [{ ...row, kind: 'chat' as const }]
            })
          }
        : model,
    agent,
    setAgent: (next: BotAgent) => setPicked({ hostId, agent: next })
  }
}
