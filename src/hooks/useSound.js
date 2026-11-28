import { useSyncExternalStore } from 'react'
import { audio } from '../audio/AudioEngine'

/** true while the generative soundtrack is playing */
export const useSound = () => useSyncExternalStore(audio.subscribe, audio.getSnapshot, () => false)
