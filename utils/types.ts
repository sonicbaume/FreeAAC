import { AACButton, AACPage, AACTree } from "@willwade/aac-processors/browser"
import type { EncodedVoice } from "./voice"

export type TtsChunk = {
  audio: Float32Array
  sampleRate: number
  /** Playback rate to apply after synthesis (for speeds outside the model's range). */
  playbackRate?: number
}

export type EncodeVoice = (
  audio: Float32Array,
  transcript: string,
  language: string,
) => Promise<EncodedVoice>

export interface ExecuTorchTtsModel {
  error: Error | undefined
  isReady: boolean
  /** 0 to 1 */
  downloadProgress: number
  /** Sampling rate of the model's audio output in Hz. */
  sampleRate?: number
  synthesize?: (text: string, speed: number) => AsyncGenerator<TtsChunk>
  synthesizeStop?: () => void
  encodeVoice?: EncodeVoice
}

type DataOnly<T> = Pick<
  T,
  {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [K in keyof T]: T[K] extends (...args: any[]) => any ? never : K
  }[keyof T]
>

export type BoardButton = DataOnly<AACButton>
export type BoardPage = Omit<
  DataOnly<AACPage>,
  "images" | "pendingMutations"
> & {
  images?: TileImage[]
}
export type BoardTree = Omit<DataOnly<AACTree>, "pages"> & {
  pages: { [key: string]: BoardPage }
}
export type TileImage = {
  content_type?: string
  data?: string
  data_url?: string
  height?: number
  id: string
  license?: {
    author_name?: string
    author_url?: string
    copyright_notice_url?: string
    type?: string
    uneditable?: boolean
  }
  path?: string
  url?: string
  width?: number
}
