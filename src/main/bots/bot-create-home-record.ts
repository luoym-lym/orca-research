import { join } from 'node:path'
import { BOT_IMPORT_REPLY_FILE } from '../../shared/bots/bot-import'
import { LOOK_AROUND_DEFAULTS } from '../../shared/bots/bot-look-around'
import { proposalSoul } from '../../shared/bots/bot-proposal'
import { botTemplate } from '../../shared/bots/bot-templates'
import { templateBotFolderName } from '../../shared/bots/bot-template-view'
import type { Bot } from '../../shared/bot-types'
import type { BotCreateParams } from '../../shared/rpc-contract/bots-params'
import type { BotStore } from './bot-controller-store'
import type { BotControllerDependencies, BotOrigin } from './bot-controller'
import { freeBotName } from './bot-free-name'
import { botHomeFolder, writeBotHome } from './bot-home'
import { makeBotsHome } from './bot-home-workspace'
import { newBotRecord } from './bot-new-record'

type HomeDependencies = Pick<
  BotControllerDependencies,
  'botsRoot' | 'filesystem' | 'createFolderWorkspace'
>

/** The new bot with its home written, not yet saved; run inside the queue. */
export async function makeBot(
  deps: HomeDependencies,
  store: BotStore,
  input: BotCreateParams,
  origin: BotOrigin = {},
  researchProjectRepoId?: string
): Promise<Bot> {
  const name = freeBotName(
    store.getBots().filter((bot) => bot.researchProjectRepoId === researchProjectRepoId),
    input.name
  )
  const draft = {
    ...newBotRecord({ ...input, name }, Date.now()),
    ...origin,
    ...(researchProjectRepoId
      ? {
          researchProjectRepoId,
          skillProjects: [researchProjectRepoId],
          lookAround: { ...LOOK_AROUND_DEFAULTS, on: false },
          tidyUp: { on: false }
        }
      : {})
  }
  if (researchProjectRepoId) {
    delete draft.firstRun
  }
  const bot: Bot = {
    ...draft,
    ...(await makeBotsHome(
      deps,
      store,
      templateBotFolderName(name, botTemplate(origin.templateId), input.templateNameShown),
      name,
      draft.agent,
      (path, folder) =>
        writeBotHome(
          deps.filesystem,
          path,
          { ...draft, folder, folderWorkspaceId: '' },
          input.seed ? proposalSoul(name, input.seed) : undefined
        )
    ))
  }
  const reply = input.importFrom?.reply?.trim()
  if (reply) {
    // The old bot's own words: read as data by the import, never sent as a turn.
    const home = botHomeFolder(bot, deps.botsRoot())
    await deps.filesystem.makeDirectory(join(home, 'import'))
    await deps.filesystem.writeText(join(home, BOT_IMPORT_REPLY_FILE), `${reply}\n`)
  }
  return bot
}
