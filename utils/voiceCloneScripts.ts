import i18n from "./i18n"

export type VoiceCloneScript = {
  id: string
  language: string
  text: string
}

export const CUSTOM_SCRIPT_ID = "custom"
export const MAX_SCRIPT_CHARS = 500

export const voiceCloneScripts: VoiceCloneScript[] = [
  {
    id: "en-1",
    language: "en",
    text: "The quick brown fox jumps over the lazy dog while the bright sun shines across the quiet river and the gentle wind moves through the tall green trees.",
  },
  {
    id: "en-2",
    language: "en",
    text: "Every morning I walk to the kitchen, make a warm cup of tea, and look out the window at the garden before starting my day.",
  },
  {
    id: "de-1",
    language: "de",
    text: "Der schnelle braune Fuchs springt über den faulen Hund, während die helle Sonne über den ruhigen Fluss scheint und der sanfte Wind durch die hohen grünen Bäume weht.",
  },
  {
    id: "es-1",
    language: "es",
    text: "El rápido zorro marrón salta sobre el perro perezoso mientras el sol brillante brilla sobre el tranquilo río y el viento suave mueve los altos árboles verdes.",
  },
  {
    id: "fr-1",
    language: "fr",
    text: "Le rapide renard brun saute par-dessus le chien paresseux pendant que le soleil brille sur la rivière tranquille et que le vent doux traverse les grands arbres verts.",
  },
  {
    id: "it-1",
    language: "it",
    text: "La veloce volpe marrone salta sopra il cane pigro mentre il sole splende sul fiume tranquillo e il vento leggero attraversa i grandi alberi verdi.",
  },
  {
    id: "pl-1",
    language: "pl",
    text: "Szybki brązowy lis przeskakuje nad leniwym psem, podczas gdy jasne słońce świeci nad spokojną rzeką, a łagodny wiatr porusza wysokimi zielonymi drzewami.",
  },
  {
    id: "pt-1",
    language: "pt",
    text: "A rápida raposa marrom pula sobre o cão preguiçoso enquanto o sol brilhante brilha sobre o rio tranquilo e o vento suave passa pelas altas árvores verdes.",
  },
]

export const getVoiceCloneScripts = (language: string) =>
  voiceCloneScripts.filter((script) => script.language === language)

export const getVoiceCloneScript = (id: string) =>
  voiceCloneScripts.find((script) => script.id === id)

export const validateScriptText = (text: string): string | undefined => {
  const trimmed = text.trim()
  if (!trimmed) return i18n.t("cloneVoice.scriptEmpty")
  if (trimmed.length > MAX_SCRIPT_CHARS) {
    return i18n.t("cloneVoice.scriptTooLong")
  }
  return undefined
}
