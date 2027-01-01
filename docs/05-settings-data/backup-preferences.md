You can save your FreeAAC settings to a file and import them on the same or another device.

## Export preferences

1. Open **Settings → Backup**.
2. Select **Export** under **Export preferences**.
3. Choose where to save the file. FreeAAC saves a JSON file named `FreeAAC_prefs.json`.

The export includes preferences such as speech engine, voice, rate, pitch, display options, interaction options, image resizing settings, and language.

It does **not** include boards, logs, or cloned voices. Back up boards separately by [exporting them as `.obz`](https://support.free-aac.org/hc/en/articles/15-import-export-boards).

## Import preferences

1. Open **Settings → Backup**.
2. Select **Import** under **Import preferences**.
3. Choose a preferences JSON file exported from FreeAAC.
4. When it succeeds, a **Preferences imported** message appears.

Importing replaces your current preferences with the values in the file. Invalid or unreadable files are ignored and leave your current settings unchanged.

## Tips

- Export preferences before changing many settings or before resetting a device.
- Preferences are device/platform specific in places (for example, neural voices and voice cloning are unavailable on web), so some imported values may fall back to defaults.
- Text-to-speech voices must be available on the target device/language; FreeAAC selects an available voice if the imported voice is missing.

## Related articles

- [Data, privacy and transfer](https://support.free-aac.org/hc/en/articles/25-data-and-transfer)
- [Import and export boards](https://support.free-aac.org/hc/en/articles/15-import-export-boards)
- [Change the app language](https://support.free-aac.org/hc/en/articles/22-app-language)
