## A board will not import

- Check the file is a valid `.obf` or `.obz` board. A renamed file with the wrong contents will fail.
- `.obz` files must be valid zip archives containing board files and a manifest.
- If the file uses a format from another AAC app, check that it is supported by the board library. Some formats may need converting to OBF/OBZ first.
- Make sure the file is not corrupted or partially downloaded. Try exporting it again from the original app or source.
- Importing a multi-board package may bring in only the main board if the package contains several boards.

## The imported board is missing links or speech

Some third-party board features do not map directly to FreeAAC. After importing, enter edit mode and check:

- Link tiles: confirm each **Navigate** target points to the correct page.
- Tile vocalizations: confirm the speech text is what you expect.
- Colours and symbols: check they display correctly.
- Advanced actions and extension fields from the source app may not be preserved.

## A link tile does not go anywhere

The linked page may have been deleted, or the link target was not imported. In edit mode, open the link tile and choose a valid page under **Navigate**. If the page no longer exists, recreate it or remove the link.

## Export does not work

- Make sure the board opens without errors first.
- On the web, the browser downloads the `.obz` file to your Downloads folder or asks where to save it.
- On mobile, use the system share/save sheet to choose a location.
- If the board is very large because of many images, wait for the export to finish and check free storage.

## Recover a board

FreeAAC has no cloud backup. If you still have an exported `.obz` file, import it to restore the board. If the board is still listed but a page is broken, try opening another page from **Jump to page** and re-exporting the board to see what can be recovered.

## Related articles

- [Import and export boards](https://support.free-aac.org/hc/en/articles/15-import-export-boards)
- [Link a tile to another page](https://support.free-aac.org/hc/en/articles/13-link-tiles)
- [Manage pages in a board](https://support.free-aac.org/hc/en/articles/14-manage-pages)
