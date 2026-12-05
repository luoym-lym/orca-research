// One research project, one assistant, one folder: the project directory.
import type { Bot, BotAgent } from '../../shared/bot-types'
import { RESEARCH_ASSISTANT_NAME } from '../../shared/project/research-assistant'
import type { BotStore } from './bot-controller-store'
import { persistBotStore, requireBotStore } from './bot-controller-store'
import type { BotControllerDependencies } from './bot-controller'
import { bindResearchHomeLookup } from './bot-home'
import { makeBot } from './bot-create-home-record'

export function watchResearchHomes(
  folders: () => readonly { id: string; folderPath: string }[]
): void {
  bindResearchHomeLookup(folders)
}

export function ensureResearchAssistantBot(
  deps: BotControllerDependencies,
  serialize: <T>(work: () => Promise<T>) => Promise<T>,
  save: (store: BotStore, bot: Bot) => Promise<Bot>,
  repoId: string,
  chooseAgent: () => Promise<BotAgent>
): Promise<Bot> {
  return serialize(async () => {
    const runtimeStore = deps.getStore()
    const repo = runtimeStore?.getRepo(repoId)
    if (repo?.projectMode !== 'research') {
      throw new Error('research_project_not_found')
    }
    const store = requireBotStore(runtimeStore)
    const existing = store.getBots().find((bot) => bot.researchProjectRepoId === repoId)
    if (existing) {
      await persistBotStore(store)
      return existing
    }
    const agent = repo.researchAssistantAgent ?? (await chooseAgent())
    if (runtimeStore?.getRepo(repoId)?.projectMode !== 'research') {
      throw new Error('research_project_not_found')
    }
    return save(
      store,
      await makeBot(
        deps,
        store,
        { name: RESEARCH_ASSISTANT_NAME, agent },
        {},
        {
          repoId,
          path: repo.path
        }
      )
    )
  })
}
