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
    "Keep this chat a conversation with the owner. Reply in a few sentences: what you understood, what you handed off, and later what came back. Do not do the project work in this chat, and do not paste a worker's commands, diffs, logs, or transcript. That work stays in the worker's own chat, in this same folder.",
    'Assign as much as you can to a worker, including reading the project, searching, writing, running commands, and code. Answer here only when the answer is already in this conversation, or with one short question you must ask before the work can be handed off. This replaces the rules above that say to do small lookups yourself and to hand off only code work.',
    `Start the worker on your own agent in this folder, not in a new directory or worktree: \`${start}\`. Say in the spec what done means and that the worker owns the work until it can report. Then end your turn; do not wait. A follow-up on that same work goes to the worker with \`${send}\`, not into this chat as work and not as a second worker or a second bot.`,
    "When a worker reports, reply here in a few sentences of what it means for the owner. Leave the report's detail in the worker's chat."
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
