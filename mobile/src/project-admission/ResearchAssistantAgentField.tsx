import { useState } from 'react'
import { NewBotAgentRow, NewBotAgentSheet } from '../bots/MobileNewBotPickers'
import type { AddProjectFlow } from './use-add-project-flow'

type AssistantAgentForm = Pick<
  AddProjectFlow['createForm'],
  'agent' | 'agentChoices' | 'setAgent' | 'creating'
>

export function ResearchAssistantAgentField(props: {
  form: AssistantAgentForm
  hostLabel: string
}) {
  const [picking, setPicking] = useState(false)
  const { agent, agentChoices, setAgent, creating } = props.form
  return (
    <>
      <NewBotAgentRow
        agent={agent ?? null}
        loading={agentChoices === null}
        disabled={creating || agentChoices === null}
        onPick={() => setPicking(true)}
      />
      {agent && agentChoices && (
        <NewBotAgentSheet
          visible={picking}
          hostLabel={props.hostLabel}
          agents={agentChoices}
          chosen={agent}
          onPick={setAgent}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}
