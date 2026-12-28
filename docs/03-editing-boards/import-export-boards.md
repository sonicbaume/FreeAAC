FreeAAC uses open board files so you can bring boards in from other AAC apps and share boards with others.

## Import a board

1. On **My boards**, select **Import board**.
2. Choose a board file from your device.
3. Wait while FreeAAC imports and opens the board.

FreeAAC currently supports importing:

- OBF/OBZ (Open Board Format)
- OPML
- DOT (Graphviz)
- Apple Panels (macOS plist)
- AsTeRICS Grid
- GoTalk NOW (`.gtbz`)
- Excel export

The file must contain a valid board with a starting page. If the file is unsupported or damaged, FreeAAC shows an error and does not add a board.

## Export a board

1. On **My boards**, tap the three-dot button next to the board.
2. Choose **Export as .obz**.
3. Choose where to save or share the `.obz` file.

Exports are a good way to back up a board or move it to another device or app. FreeAAC does not sync boards, so exports are the reliable way to keep a copy.

## What is preserved

FreeAAC saves boards using the Open Board Format (OBF/OBZ). Common properties such as tile labels, vocalizations, symbols/images, colours, visibility, page links, and grid layout are preserved when importing and exporting.

Some advanced fields in third-party board files may not survive a round trip. In particular, special action strings, extension fields, and absolute positioning from other apps are not fully represented by FreeAAC's board model. Check imported boards carefully after importing, especially link tiles and tile speech.

## Related articles

- [Create, open and manage boards](https://support.free-aac.org/hc/en/articles/6-manage-boards)
- [Add photos and custom images](https://support.free-aac.org/hc/en/articles/16-custom-images)
- [Troubleshoot board import, export and page problems](https://support.free-aac.org/hc/en/articles/28-troubleshoot-boards)
