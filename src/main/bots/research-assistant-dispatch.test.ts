import { describe, expect, it } from 'vitest'
import { folderWorkspaceKey } from '../../shared/workspace/identity/workspace-scope'
import { researchWorkerStartPlacement } from './research-assistant-dispatch'

const assistant = { folderWorkspaceId: 'home', researchProjectRepoId: 'paper' }
const other = { folderWorkspaceId: 'other' }
const bots = { list: () => [assistant, other] }
const repos = [
  { id: 'paper', projectMode: 'research' as const },
  { id: 'app', projectMode: 'general' as const }
]
const caller = { workspaceId: folderWorkspaceKey('home') }
const projectFolder = { repo: undefined, worktree: 'folder:home' }

describe('research assistant worker placement', () => {
  it('keeps every start from the assistant in that one project folder', () => {
    expect(
      researchWorkerStartPlacement({ bots, repos, caller, repo: undefined, worktree: undefined })
    ).toEqual(projectFolder)
    expect(
      researchWorkerStartPlacement({
        bots,
        repos,
        caller,
        repo: 'id:paper',
        worktree: 'new-child'
      })
    ).toEqual(projectFolder)
    expect(
      researchWorkerStartPlacement({
        bots,
        repos,
        caller: { workspaceId: folderWorkspaceKey('other') },
        repo: undefined,
        worktree: 'new-child'
      })
    ).toEqual({ repo: undefined, worktree: 'new-child' })
    expect(
      researchWorkerStartPlacement({
        bots,
        repos: [{ id: 'paper', projectMode: 'general' }],
        caller,
        repo: undefined,
        worktree: 'current'
      })
    ).toEqual({ repo: undefined, worktree: 'current' })
  })
})
