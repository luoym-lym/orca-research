import { findIndexedRepoOwnerForHost } from '@/lib/workspace/ownership/repo-owner-index'
import { readHostBots } from '@/lib/bot-catalog-snapshot'
import { findFirstIndexedWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner-index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import type {
  AgentLaunchRouteStore,
  ProspectiveWorkspace
} from '@/lib/agent-session/launch/routing/agent-launch-route-input'
import {
  LOCAL_EXECUTION_HOST_ID,
  parseExecutionHostId,
  toRuntimeExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { Repo } from '../../../../../shared/repository/repo-types'

export function researchProjectForWorktree(
  repos: readonly Repo[] | undefined,
  worktree: Worktree,
  executionHostId?: ExecutionHostId
): Repo | null {
  const hostId =
    executionHostId ??
    worktree.hostId ??
    (worktree.runtimeOwnerEnvironmentId
      ? toRuntimeExecutionHostId(worktree.runtimeOwnerEnvironmentId)
      : LOCAL_EXECUTION_HOST_ID)
  const repo = findIndexedRepoOwnerForHost(repos, worktree.repoId, hostId)
  return repo?.projectMode === 'research' ? repo : null
}

export function isResearchLaunchWorkspace(
  store: Pick<AgentLaunchRouteStore, 'repos' | 'worktreesByRepo'>,
  workspace: Pick<ProspectiveWorkspace, 'worktreeId' | 'repoId'>,
  executionHostId: string
): boolean {
  const scope = workspace.worktreeId ? parseWorkspaceKey(workspace.worktreeId) : null
  const host = parseExecutionHostId(executionHostId)?.id
  if (scope?.type === 'folder' && host) {
    return readHostBots(host).some(
      (bot) =>
        bot.folderWorkspaceId === scope.folderWorkspaceId && bot.researchProjectRepoId !== undefined
    )
  }
  const repoId =
    workspace.repoId ??
    (workspace.worktreeId
      ? findFirstIndexedWorktree<Worktree>(selectWorktreesByRepo(store) ?? {}, workspace.worktreeId)
          ?.repoId
      : undefined)
  return (
    !!repoId &&
    !!host &&
    findIndexedRepoOwnerForHost(store.repos, repoId, host)?.projectMode === 'research'
  )
}
