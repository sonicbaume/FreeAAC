FreeAAC is designed to keep your information on your own device. It does not require an account and does not sync boards, preferences, logs, or voices to a cloud service.

## What is stored on your device

- **Boards and pages**: stored as Open Board Format files in the app's local storage.
- **Board list, preferences, and logs**: stored locally in app storage.
- **Cloned voices**: stored locally on the device and never sent to a server.
- **Images**: embedded in board files.

On the web version, boards are stored in your browser's private origin storage (OPFS), and preferences/logs are stored in browser storage. The web app also uses a service worker to cache the app for offline use.

## Moving boards between devices and platforms

Boards are not synced automatically. To move a board to another device or platform:

1. On the source device, open **My boards**, tap the three-dot button next to the board, and choose **Export as .obz**.
2. Transfer the `.obz` file to the other device (for example by email, cloud upload, or file sharing).
3. On the other device, open **My boards** and select **Import board**.
4. Choose the `.obz` file. FreeAAC imports the board and opens it.

Use the same process to back up a board before changing devices or clearing app data. See [Import and export boards](https://support.free-aac.org/hc/en/articles/15-import-export-boards) for supported formats and details of what is preserved.

## Transferring preferences

Preferences are separate from boards. Export them from **Settings → Backup → Export preferences** and import them on the other device with **Import preferences**. Preference exports do not include boards, logs, or cloned voices. See [Back up and restore preferences](https://support.free-aac.org/hc/en/articles/23-backup-preferences).

## Logs

Event logging is optional and off by default. If you turn it on, the history stays on the device where it was recorded. You can export it as an `.obl` file from **Settings → Logging**. Treat log files as sensitive personal data and only share them with people you trust. See [Event logging and OBL export](https://support.free-aac.org/hc/en/articles/24-event-logging).

## Cloned voices

Cloned voices are created and stored on the device where you recorded them. Your recording and the cloned voice stay on this device and are never sent to any server; the recording is processed on-device to create the voice. Cloned voices are not included in preference exports and are not transferred with boards. To use a cloned voice on another device, record it again there.

## What leaves your device

FreeAAC uses the internet only for features that need it:

- Downloading template boards.
- Searching online symbol libraries while editing a board.
- Downloading neural text-to-speech models the first time you use them.
- Opening support, privacy, or project links in your browser.

FreeAAC does not upload your boards, logs, or voice recordings.

## Clearing your data

Because data is local, it is removed when you:

- Clear site data or browser storage for the web app.
- Uninstall the Android or iOS app.
- Delete a board inside FreeAAC (removes that board's files).
- Delete logs in Settings.
- Delete a cloned voice in Settings.

Export boards and preferences first if you want a backup.

## Permissions

FreeAAC may ask for:

- **Camera / photos**: to add images to tiles.
- **Microphone**: to record a voice sample for voice cloning on mobile.

You can deny permissions and still use the rest of the app.

## Privacy Policy

Read the full [Privacy Policy](https://support.free-aac.org/hc/en/articles/1-privacy-policy) for details about how Sonic Baume Ltd handles information in FreeAAC.

## Related articles

- [Back up and restore preferences](https://support.free-aac.org/hc/en/articles/23-backup-preferences)
- [Event logging and OBL export](https://support.free-aac.org/hc/en/articles/24-event-logging)
- [Clone your own voice](https://support.free-aac.org/hc/en/articles/18-clone-voice)
