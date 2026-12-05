import { useState } from 'react'
import type { BotAgent } from '../../../src/shared/bot-types'
import { newBotAgent } from '../../../src/shared/bots/bot-agent-choices'
import type { ProjectMode } from '../../../src/shared/project/project-types'
import { useNewBotAgentChoices } from '../bots/MobileNewBotPickers'
import type { MobileWorkspaceRepo } from '../new-workspace/creation/forms/new-worktree-modal-types'
import { createHostProject } from './project-admission-operations'
import type { ProjectAdmissionHost } from './use-project-admission-hosts'

export function useCreateProjectForm(
  host: ProjectAdmissionHost | null,
  parent: string | null,
  visible: boolean
) {
  const [name, setName] = useState('')
  const [mode, setMode] = useState<ProjectMode>('general')
  const [pickedAgent, setPickedAgent] = useState<BotAgent>()
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const answer = useNewBotAgentChoices(
    visible && mode === 'research' ? (host?.client ?? null) : null
  )
  const agent =
    pickedAgent ?? (answer ? newBotAgent(answer.agents, answer.defaultAgent) : undefined)

  async function create(
    onCreated: (repo: MobileWorkspaceRepo, host: ProjectAdmissionHost) => void
  ): Promise<void> {
    const trimmed = name.trim()
    if (!host || !parent || !trimmed || creating) {
      return
    }
    setCreating(true)
    setError(null)
    try {
      const repo = await createHostProject(host.client, parent, trimmed, mode, agent)
      setName('')
      onCreated(repo, host)
    } catch (failure) {
      setError(() => failure ?? String(failure))
    } finally {
      setCreating(false)
    }
  }

  return {
    form: {
      name,
      setName: (value: string) => {
        setName(value)
        setError(null)
      },
      mode,
      setMode: (value: ProjectMode) => {
        setMode(value)
        setError(null)
      },
      agent,
      agentChoices: answer?.agents ?? null,
      setAgent: setPickedAgent,
      parent,
      creating,
      error,
      create
    },
    reset: () => {
      setMode('general')
      setPickedAgent(undefined)
      setError(null)
    },
    clearAgent: () => setPickedAgent(undefined)
  }
}
