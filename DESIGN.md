---
name: Telemorph
colors:
  light:
    ground: '#eaeff3'
    surface: '#ffffff'
    hover: '#ffffff'
    ink: '#17212b'
    ink-soft: '#526170'
    line: '#cfd8e0'
    control-line: '#8594a2'
    action: '#17212b'
    action-hover: '#2b3a49'
    on-action: '#ffffff'
    switch-track: '#cfd8e0'
    switch-on: '#ffffff'
    focus: '#1b74bd'
    error: '#b3261e'
    error-ground: '#fbe9e7'
  dark:
    ground: '#000000'
    surface: '#0a0a0a'
    hover: '#1a1a1a'
    ink: '#ededed'
    ink-soft: '#a1a1a1'
    line: '#2a2a2a'
    control-line: '#707070'
    action: '#ededed'
    action-hover: '#cccccc'
    on-action: '#0a0a0a'
    switch-track: '#1a1a1a'
    switch-on: '#404040'
    focus: '#52a8ff'
    error: '#ff9592'
    error-ground: '#2a1314'
typography:
  display: { fontFamily: Unbounded, fontWeight: 500, letterSpacing: -0.02em }
  body: { fontFamily: Onest, fontSize: 16px, lineHeight: 1.5, weights: [400, 500, 600] }
rounded:
  control: 12px
  card: 16px
  stage: 32px
  phone: 38px
spacing:
  gutter: clamp(16px, 3.4vw, 48px)
  max-width: 1520px
---

# Telemorph design system

The tokens above match the CSS variables at the top of `index.html`. Change both together.

## The idea

**The page is neutral and the theme brings the color.** People come here to look at a Telegram theme, so the preview is the main event. Its backdrop, the stage, takes on the wallpaper of whichever theme is open. Everything around it stays quiet so it never competes with those colors.

Keep decoration out of the page itself: no background animation, no gradients or glows outside the stage, no emoji as icons.

## Color

- `ground` is the page, `surface` is anything you can put something into or that holds the open theme.
- `ink` is text, `ink-soft` is supporting text. Both are readable on `ground` and `surface`.
- `action` fills the primary button. It is ink, not a brand color, so it works beside any theme.
- `control-line` outlines inputs and secondary buttons. `line` is only for dividers.
- `focus` is only for keyboard focus rings, `error` only for errors.
- `hover` fills rows and outlined buttons under the pointer.
- Dark mode is true black with neutral grays. Don't tint it.
- The page follows the device until someone uses the header toggle, which sets `data-theme` on `<html>` and is remembered. Every new color needs both values.

Colors inside the phone previews come from the open theme and are set inline by `renderPreview`. Never use page tokens there.

## Type

- **Unbounded** is for the wordmark, the page heading and the result heading. Nothing else.
- **Onest** is for everything else.
- Both cover Cyrillic, which many theme names use. Any replacement must too.
- Use sentence case. Use tabular figures for hex values and percentages.
- Inputs stay at 16px or larger, or iOS zooms the page when they are focused.

## Layout

| Width | Layout |
|---|---|
| Below 640px | One column. The stage runs edge to edge and shows one phone at a time, with a Conversation / Chat list switch. |
| 640 to 1023px | One column. Both phones sit side by side. |
| 1024 to 1359px | A sticky panel (320 to 392px) on the left. The stage and color editor are on the right. |
| 1360px and up | Same until a theme opens. Then the stage stays in view in the middle, with the colors in a 280px column beside it. |

Below 1024px, the Convert button is fixed to the bottom of the screen while a theme is open. The result section becomes two columns at 900px.

## Components

- **Buttons:** 48px minimum height, 12px corners. Primary is filled, secondary is outlined. One primary button per step.
- **Drop zone:** dashed outline, solid on hover or while a file is dragged. Files can be dropped anywhere on the page.
- **Loaded card:** a thumbnail of the wallpaper, the theme name and where it came from. It replaces the drop zone and link field.
- **Phone previews:** 288 by 572px at most. Only these and floating panels have a shadow.
- **Color swatch:** a 36px circle with a plain name and hex value. The row opens the color picker. The link button beside it matches the color to another one, and the hex value then reads "Same as Message bar".
- **Color picker and slider:** plain JavaScript versions of beUI's Color Picker and Range Slider. The swatch circle grows into the picker, and its presets are the colors already in the theme. The slider moves in steps of 5%.
- **Match list:** opens beside its button, or as a bottom sheet below 640px.
- **Undo and redo:** a small toolbar with a step count. It floats on the canvas, and joins the Convert bar below 1024px.
- **Theme toggle:** a 44px round button in the header. The new theme rises from the bottom edge in 400ms. It is a plain JavaScript version of beUI's Theme Toggle, rectangle variant.
- **Icons:** line icons from the SVG symbols at the top of `<body>`, 1.8 stroke.
- **Dividers:** separate the result with a line rather than another card.

## Quality floor

- No sideways scrolling from 320px up.
- Touch targets are at least 40px tall, 44px or more where there is room.
- Focus is always visible, and moves to the new content when a theme opens or converts.
- Animation is limited to the loading spinner, the theme change, the scroll to the result, and the picker and slider responding to a press. Reduced motion is respected.
