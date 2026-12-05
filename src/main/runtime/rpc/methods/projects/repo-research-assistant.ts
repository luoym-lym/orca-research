import { isBotAgent } from '../../../../../shared/bot-types'
import { newBotAgent } from '../../../../../shared/bots/bot-agent-choices'
import { RepoResearchAssistant } from '../../../../../shared/rpc-contract/projects/repo-params'
import { runtimeBotChats } from '../../../../bots/bot-chat-session'
import { defineMethod } from '../../core'
import { hostBotAgentChoices } from '../bots-agent-choices'
import { ownerOnly } from '../bots-caller-gates'

export const REPO_RESEARCH_ASSISTANT_METHOD = defineMethod({
  name: 'repo.openResearchAssistant',
  permission: 'workspace',
  params: RepoResearchAssistant,
  handler: async ({ repoId }, context) => {
    ownerOnly(context, 'Only the owner can open the project assistant in Orca.')
    const { runtime } = context
    runtime.bots.assertEnabled()
    const bot = await runtime.bots.ensureResearchAssistant(repoId, async () => {
      const { agents, defaultAgent, unavailable } = await hostBotAgentChoices(runtime)
      const configured = runtime.requireStore().getSettings().defaultTuiAgent
      return (
        newBotAgent(
          agents.filter((agent) => !unavailable[agent]),
          defaultAgent
        ) ?? (configured && isBotAgent(configured) ? configured : 'claude')
      )
    })
    const sessionId = await runtimeBotChats(runtime).ensure(bot.id)
    return { bot, sessionId }
  }
})
