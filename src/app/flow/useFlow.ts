import { useContext } from 'react'
import { FlowContext, type FlowApi } from './FlowContext'

export function useFlow(): FlowApi {
  const flow = useContext(FlowContext)
  if (!flow) throw new Error('useFlow must be used inside FlowProvider')
  return flow
}
