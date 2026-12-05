// A Research project's one assistant. Its workers stay in that project's one folder.
import type { Bot, BotAgent } from '../../shared/bot-types'
import type { Repo } from '../../shared/repository/repo-types'
import { folderWorkspaceKey } from '../../shared/workspace/identity/workspace-scope'
import { botOfHome } from './bot-home-membership'
import { BOT_ORCA_CLI } from './bot-preamble'

type ResearchProject = Pick<Repo, 'id' | 'displayName' | 'path'>

/** Appended after the ordinary bot rules, so it can replace the code-only and small-lookup lines. */
export function researchAssistantSessionNote(
  project: ResearchProject,
  agent: BotAgent,
  workspaceKey: string
): string {
  const start = `${BOT_ORCA_CLI} orchestration worker-start --worktree ${workspaceKey} --agent ${agent} --spec "..."`
  const send = `${BOT_ORCA_CLI} orchestration send --to dispatch:<id>`
  return [
    `You are this Research project's only bot, and this folder is its only workspace. The project is ${JSON.stringify(project.displayName)} at ${JSON.stringify(project.path)}. The owner talks only to you in this chat. Your bot files stay in this folder, and so does every worker you start.`,
    "Keep this chat a handoff. Say what you assigned, in a few sentences, then end your turn. This chat lists what each worker is doing. When one finishes or gets stuck, one sentence comes back, and that sentence is the result. The worker's process, errors, and long output stay in its own chat. Open that chat from the list. Do not paste them here.",
    'Assign as much as you can to a worker, including reading the project, searching, writing, running commands, and code. Answer here only when the answer is already in this conversation, or with one short question you must ask before the work can be handed off. This replaces the rules above that say to do small lookups yourself and to hand off only code work.',
    `Start the worker on your own agent in this folder, not in a new directory or worktree: \`${start}\`. Say in the spec what done means and that the worker owns the work until it can report. Then end your turn; do not wait. A follow-up on that same work goes to the worker with \`${send}\`, not into this chat as work and not as a second worker or a second bot.`,
    "The owner takes a task back with Take back on that worker in the list. The task is in this chat again. Continue with the owner in one sentence, and do not paste the worker's transcript."
  ].join('\n\n')
}

/** A start from the assistant's home always uses that one project folder. A new worktree or another
 *  repo would be a second directory, which this project does not have. */
export function researchWorkerStartPlacement(args: {
  bots:
    | { list: () => readonly Pick<Bot, 'folderWorkspaceId' | 'researchProjectRepoId'>[] }
    | undefined
  repos: readonly Pick<Repo, 'id' | 'projectMode'>[]
  caller: { workspaceId: string } | undefined
  repo: string | undefined
  worktree: string | undefined
}): { repo: string | undefined; worktree: string | undefined } {
  const { repo, worktree } = args
  const bot = botOfHome(args.bots, args.caller)
  const projectId = bot?.researchProjectRepoId
  const project = projectId
    ? args.repos.find((entry) => entry.id === projectId && entry.projectMode === 'research')
    : undefined
  if (!project || !bot?.folderWorkspaceId) {
    return { repo, worktree }
  }
  return { repo: undefined, worktree: folderWorkspaceKey(bot.folderWorkspaceId) }
}

const HANDOFF_SENTENCE = 160

type ResearchCatalog = {
  bots: readonly Pick<Bot, 'folderWorkspaceId' | 'researchProjectRepoId'>[]
  repos: readonly Pick<Repo, 'id' | 'projectMode'>[]
}

let researchCatalog: (() => ResearchCatalog) | null = null

/** The running host registers this so worker mail can tell a research assistant's chat from any other. */
export function bindResearchCatalog(read: () => ResearchCatalog): void {
  researchCatalog = read
}

/** True when this workspace is still a research project's one assistant. */
export function isResearchAssistantWorkspace(
  workspaceId: string | undefined,
  source: ResearchCatalog | null = researchCatalog?.() ?? null
): boolean {
  if (!workspaceId || !source) {
    return false
  }
  const bot = botOfHome({ list: () => source.bots }, { workspaceId })
  const projectId = bot?.researchProjectRepoId
  return projectId
    ? source.repos.some((repo) => repo.id === projectId && repo.projectMode === 'research')
    : false
}

function oneClause(text: string | undefined): string {
  const line =
    (text ?? '')
      .split('\n')
      .map((entry) => entry.trim())
      .find((entry) => entry.length > 0) ?? ''
  const clipped = line.split(/\b(?:Last output|Full output)\b/i)[0] ?? ''
  return (
    clipped
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=[.!?])\s/)[0]
      ?.replace(/[.!?]+$/, '')
      .trim() ?? ''
  )
}

function asSentence(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  const limited =
    clean.length > HANDOFF_SENTENCE ? `${clean.slice(0, HANDOFF_SENTENCE - 1)}…` : clean
  return /[.!?…]$/.test(limited) ? limited : `${limited}.`
}

/** The one sentence a research assistant's chat keeps. Anything longer stays in the worker's chat. */
export function researchHandoffSentence(args: {
  task: string
  kind: 'result' | 'stuck' | 'working' | 'taken-back'
  detail?: string
}): string {
  const task = oneClause(args.task).slice(0, 80) || 'this task'
  if (args.kind === 'taken-back') {
    return asSentence(`You took ${task} back`)
  }
  const detail = oneClause(args.detail).slice(0, 120)
  if (args.kind === 'result') {
    return asSentence(detail || `Finished ${task}`)
  }
  if (args.kind === 'stuck') {
    return asSentence(detail ? `Stuck on ${task}: ${detail}` : `Stuck on ${task}`)
  }
  return asSentence(detail ? `Still working on ${task}: ${detail}` : `Still working on ${task}`)
}

/** The project and the folder are fixed when the assistant is created. An update cannot move either. */
export function assertResearchAssistantBinding(
  before: Pick<Bot, 'researchProjectRepoId' | 'folderWorkspaceId'>,
  after: Pick<Bot, 'researchProjectRepoId' | 'folderWorkspaceId'>
): void {
  if (
    before.researchProjectRepoId !== after.researchProjectRepoId ||
    (before.researchProjectRepoId !== undefined &&
      before.folderWorkspaceId !== after.folderWorkspaceId)
  ) {
    throw new Error('research_assistant_bound')
  }
}
