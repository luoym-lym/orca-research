import { describe, expect, it } from 'vitest'
import { folderWorkspaceKey } from '../../shared/workspace/identity/workspace-scope'
import {
  isResearchAssistantWorkspace,
  researchHandoffSentence,
  researchWorkerStartPlacement
} from './research-assistant-dispatch'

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

const longReport = [
  'Surveyed the notes. Found three gaps. Nothing else is blocking.',
  '',
  'Last output:',
  'Error: permission denied',
  'at run (worker.ts:40)',
  'Full output: orchestration worker-read --dispatch d1'
].join('\n')

describe('research handoff mail', () => {
  it('keeps one sentence and drops the worker log', () => {
    const result = researchHandoffSentence({
      task: 'Survey the notes',
      kind: 'result',
      detail: longReport
    })
    expect(result).toBe('Surveyed the notes.')
    expect(result.includes('\n')).toBe(false)
    expect(result.includes('Last output')).toBe(false)
    expect(result.includes('Full output')).toBe(false)

    const stuck = researchHandoffSentence({
      task: 'Survey the notes',
      kind: 'stuck',
      detail: 'Error: permission denied\nLast output:\nstack'
    })
    expect(stuck).toBe('Stuck on Survey the notes: Error: permission denied.')
    expect(stuck.includes('Last output')).toBe(false)

    expect(
      researchHandoffSentence({ task: 'Survey the notes', kind: 'taken-back', detail: longReport })
    ).toBe('You took Survey the notes back.')
    expect(researchHandoffSentence({ task: '', kind: 'working', detail: '' }).includes('\n')).toBe(
      false
    )
  })

  it('recognizes only a research assistant home', () => {
    const source = { bots: [assistant, other], repos }
    expect(isResearchAssistantWorkspace(folderWorkspaceKey('home'), source)).toBe(true)
    expect(isResearchAssistantWorkspace(folderWorkspaceKey('other'), source)).toBe(false)
    expect(isResearchAssistantWorkspace(folderWorkspaceKey('home'), null)).toBe(false)
    expect(
      isResearchAssistantWorkspace(folderWorkspaceKey('home'), {
        bots: [assistant],
        repos: [{ id: 'paper', projectMode: 'general' }]
      })
    ).toBe(false)
  })
})
