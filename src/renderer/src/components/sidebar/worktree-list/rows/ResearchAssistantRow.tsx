import { Bot } from 'lucide-react'
import { useBots } from '@/lib/bot-catalog'
import { cn } from '@/lib/class-names'
import { openResearchAssistant } from '@/lib/workspace/research/open-research-assistant'
import { useAppStore } from '@/store/index'
import { getRepoExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { RESEARCH_ASSISTANT_NAME } from '../../../../../../shared/project/research-assistant'
import { folderWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { getProjectGroupHeaderPaddingLeft } from './indentation'

export function ResearchAssistantRow({ repo, depth }: { repo: Repo; depth: number }) {
  const hostId = getRepoExecutionHostId(repo)
  const assistant = useBots().find(
    (bot) => bot.hostId === hostId && bot.researchProjectRepoId === repo.id
  )
  const selected = useAppStore(
    (state) =>
      !!assistant &&
      state.activeView === 'terminal' &&
      state.activeWorktreeId === folderWorkspaceKey(assistant.folderWorkspaceId) &&
      (!state.activeWorkspaceExecutionHostId || state.activeWorkspaceExecutionHostId === hostId)
  )
  return (
    <button
      type="button"
      aria-current={selected ? 'page' : undefined}
      className={cn(
        'flex h-7 w-full min-w-0 items-center gap-1.5 rounded-md pr-2 text-left text-xs text-muted-foreground hover:bg-worktree-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        selected && 'bg-worktree-sidebar-accent text-foreground'
      )}
      style={{ paddingLeft: getProjectGroupHeaderPaddingLeft(depth) + 16 }}
      onClick={() => void openResearchAssistant(repo)}
    >
      <Bot className="size-3.5 shrink-0" />
      <span className="truncate">{assistant?.name ?? RESEARCH_ASSISTANT_NAME}</span>
    </button>
  )
}
