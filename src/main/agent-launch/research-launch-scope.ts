import type { TerminalWorkspaceLaunchScope } from '../runtime/orchestration/terminal-authority/structured-sessions/runtime-legacy-worker-terminal-recovery-types'
import type { OrcaRuntimeService } from '../runtime/orca-runtime'

export function isResearchLaunchScope(
  runtime: Pick<OrcaRuntimeService, 'bots'>,
  workspace: TerminalWorkspaceLaunchScope
): boolean {
  const folderId = workspace.folderWorkspace?.id
  return (
    workspace.repo?.projectMode === 'research' ||
    (!!folderId &&
      runtime.bots
        .list()
        .some(
          (bot) => bot.folderWorkspaceId === folderId && bot.researchProjectRepoId !== undefined
        ))
  )
}
