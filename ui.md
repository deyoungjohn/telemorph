# Working on the Telemorph interface

Read this before changing the interface. Colors, type and sizes are in [`DESIGN.md`](DESIGN.md).

## How the page works

The page is in `index.html`: styles, markup and script. The color picker and slider are in `beui.js` and `beui.css`. There is no build step.

1. **Choose.** Open a file, paste a link, or try an example. A sample theme fills the preview until then.
2. **Adjust.** The preview takes on the theme. Colors and bubble opacity can be edited, colors can be matched to each other, and every edit can be undone.
3. **Convert.** The result appears below with the download, the wallpaper (iOS only) and steps for applying it.

The app works out the direction from the theme: `.attheme` files and Telegram links convert to iOS, `.tgios-theme` files convert to Android. Don't add a direction switch.

## States

| State | Set by | What shows |
|---|---|---|
| Nothing open | `resetState()` | Drop zone, link field, sample preview |
| Theme open | `showLoaded()`, adds `is-loaded` to `<body>` | Loaded card, Convert button, color editor |
| Converted | `performConversion()`, adds `is-converted` to `<body>` | Result section |

## Editing

- **Every edit takes the same path.** Change the theme with `setColor()`, then call `showEdit()`. It clears the old result and redraws the preview and editor.
- **History:** set `pendingEdit` to a name while someone is dragging, then call `commitPending()` when they let go, so a drag is one step. For single actions, call `addStep()`.
- **What a step holds:** `takeState()` copies everything that can be edited. Anything new that people can change must be added there and restored in `stepHistory()`.
- **Matching:** `theme.links` maps a color to the one it follows. `setColor()` passes changes along. Picking a color by hand ends its match. `follows()` prevents loops.

## Things that are easy to break

- **Colors that must be exported by hand:** header text, chat names, message previews and the date label are written to iOS files by `editedIOSColors`, and only when someone edited them. A new color in the editor may need the same.
- **Color keys:** names such as `In Bubble` link the editor to the converter. To change what people see, edit `COLOR_GROUPS`, not the keys.
- **Generated wallpapers:** themes from links have a wallpaper drawn from their colors, marked `wallpaperGenerated`. Editing the wallpaper color discards it so it is redrawn on conversion.
- **File picker:** it has no `accept` filter, because phones can gray out file types they don't recognize. `handleFile` checks the type instead.

## Writing

- Use plain words from the user's side: "Sent bubble", not "Out Bubble".
- Buttons say what happens: "Convert to iOS", "Download theme".
- Errors say what went wrong and what to do next.
- Don't promise exact colors from Telegram links. The link page only gives background colors, so the rest are matched to them.

## Before you push

- Check 320, 375, 640, 768, 1024 and 1440px, in light and dark.
- Open an `.attheme` file, a `.tgios-theme` file and a link. Convert and download each one.
- Match two colors, change the first one, then undo everything and redo it.
- Try a long theme name and a file that isn't a theme.
