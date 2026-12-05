import { createContext, useContext, type ReactNode } from 'react'

const ResearchHandoffContext = createContext(false)

/** Set by a research assistant's chat. Its worker list calls the same stop Take back. */
export function ResearchHandoffProvider({
  enabled,
  children
}: {
  enabled: boolean
  children: ReactNode
}) {
  return (
    <ResearchHandoffContext.Provider value={enabled}>{children}</ResearchHandoffContext.Provider>
  )
}

export function useResearchHandoff(): boolean {
  return useContext(ResearchHandoffContext)
}
