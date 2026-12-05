// A research assistant's chat keeps one sentence. The worker's own chat keeps the rest.
import { buildOrchestrationTaskDisplayMetadata } from '../../../../../shared/orchestration/orchestration-task-display'
import {
  isResearchAssistantWorkspace,
  researchHandoffSentence
} from '../../../../bots/research-assistant-dispatch'
import { readAgentSessionRecordStore } from '../../addressing/session-lineage/structured-session-lineage'

type HandoffKind = 'result' | 'stuck' | 'working'

/** The session that owns this run, when that session is still a research assistant's home. */
export function isResearchCoordinatorSession(sessionId: string | null | undefined): boolean {
  if (!sessionId) {
    return false
  }
  try {
    const workspaceId = readAgentSessionRecordStore()?.getRecord(sessionId)?.location.workspaceId
    return isResearchAssistantWorkspace(workspaceId)
  } catch {
    return false
  }
}

/** Leave every other bot's mail as it was written. A research chat gets one sentence. */
export function researchCoordinatorMail(args: {
  sessionId: string | null | undefined
  task: string
  body: string
  kind: HandoffKind
  takenBack?: boolean
}): string {
  if (!isResearchCoordinatorSession(args.sessionId)) {
    return args.body
  }
  return researchHandoffSentence({
    task: args.task,
    kind: args.takenBack && args.kind !== 'result' ? 'taken-back' : args.kind,
    detail: args.body
  })
}

type MailTask = {
  spec?: string | null
  task_title?: string | null
  display_name?: string | null
}

type MailDispatch = {
  task_id: string
  run_id: string
  termination_reason?: string | null
}

/** A worker's own worker_done, escalation, or status, shortened when its coordinator is a research assistant. */
export function researchSentMail(
  db: {
    getRun?: (id: string) => { coordinator_orca_session_id?: string | null } | undefined
    getTask?: (id: string, runId?: string) => MailTask | undefined
  },
  runId: string | undefined,
  type: string,
  body: string | undefined,
  dispatch: MailDispatch | undefined
): string {
  const text = body ?? ''
  if (type !== 'worker_done' && type !== 'escalation' && type !== 'status') {
    return text
  }
  const taskRow = dispatch ? db.getTask?.(dispatch.task_id, dispatch.run_id) : undefined
  const titled =
    typeof taskRow?.spec === 'string'
      ? buildOrchestrationTaskDisplayMetadata({
          spec: taskRow.spec,
          taskTitle: taskRow.task_title,
          displayName: taskRow.display_name
        }).taskTitle
      : ''
  return researchCoordinatorMail({
    sessionId: runId ? db.getRun?.(runId)?.coordinator_orca_session_id : undefined,
    task: titled || dispatch?.task_id || 'this task',
    body: text,
    kind: type === 'worker_done' ? 'result' : type === 'escalation' ? 'stuck' : 'working',
    takenBack: dispatch?.termination_reason === 'operator_close'
  })
}
