Voice cloning is available on Android and iOS only. Here are common issues and fixes.

## Microphone permission is denied

FreeAAC needs microphone access to record your voice sample.

1. Open your device's Settings → Apps → FreeAAC → Permissions.
2. Allow **Microphone**.
3. Return to FreeAAC and try recording again.

## Recording is too short or too long

Recordings must be at least 1 second and at most 20 seconds. Aim for 5–15 seconds of clear speech. If you stop too early, FreeAAC asks you to record a longer sample. Start a new recording and read the full script at a steady pace.

## Script errors

- **Enter or choose a script to read**: choose a provided script or type your own before recording.
- **Script is too long**: custom scripts must be at most 500 characters. Shorten the script.
- You must read the script exactly as written, because the text is used to encode your voice.

## Encoding fails or gets stuck

- Wait for the cloned-voice model to finish downloading and for the status to show **Ready** before encoding.
- Select **Try again** after an encoding error.
- Go **Back**, choose the recording again, and retry.
- Restart the app if the model appears stuck loading.
- Make sure the device has enough free storage and memory for on-device encoding.

## I cannot find my cloned voice

Cloned voices are saved on the device where you recorded them. They are not synced to other devices and are not included in preference exports. Go to **Settings → Engine → 🎙️ Cloned voice** and open the **Voice** list. If you deleted the voice, you will need to record it again.

## Related articles

- [Clone your own voice](https://support.free-aac.org/hc/en/articles/18-clone-voice)
- [Choose a voice and speech engine](https://support.free-aac.org/hc/en/articles/17-choose-voice)
- [Data, privacy and transfer](https://support.free-aac.org/hc/en/articles/25-data-and-transfer)
