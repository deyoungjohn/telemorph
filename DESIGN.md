---
name: Telemorph
colors:
  light:
    ground: '#eaeff3'
    surface: '#ffffff'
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
    ground: '#0e1621'
    surface: '#17212b'
    ink: '#f2f6f9'
    ink-soft: '#9fb0c0'
    line: '#2a3846'
    control-line: '#64788b'
    action: '#f2f6f9'
    action-hover: '#d3dee7'
    on-action: '#17212b'
    switch-track: '#17212b'
    switch-on: '#34475a'
    focus: '#5eb5f7'
    error: '#ffb4ab'
    error-ground: '#3a1e1e'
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
- Light and dark follow the device through `prefers-color-scheme`. Every new color needs both values.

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
| 1024px and up | A sticky panel (320 to 392px) on the left. The stage and color editor are on the right. |

Below 1024px, the Convert button is fixed to the bottom of the screen while a theme is open. The result section becomes two columns at 900px.

## Components

- **Buttons:** 48px minimum height, 12px corners. Primary is filled, secondary is outlined. One primary button per step.
- **Drop zone:** dashed outline, solid on hover or while a file is dragged. Files can be dropped anywhere on the page.
- **Loaded card:** a thumbnail of the wallpaper, the theme name and where it came from. It replaces the drop zone and link field.
- **Phone previews:** 288 by 572px at most. These are the only elements with a shadow.
- **Color swatch:** a 36px circle with a plain name and hex value. The whole row opens the color picker.
- **Icons:** line icons from the SVG symbols at the top of `<body>`, 1.8 stroke.
- **Dividers:** separate the result with a line rather than another card.

## Quality floor

- No sideways scrolling from 320px up.
- Touch targets are at least 40px tall, 44px or more where there is room.
- Focus is always visible, and moves to the new content when a theme opens or converts.
- Animation is limited to the loading spinner and the scroll to the result. Reduced motion is respected.
