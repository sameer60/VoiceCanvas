## DESIGN.md

```markdown
# DESIGN.md

## Principles
Quiet interface around a hand-drawn canvas. Restraint over decoration. Professional, calm, fast.

## Forbidden
Gradients, glows, glassmorphism, purple or neon colors, decorative icons, bouncy animation, emoji, marketing language inside the app.

## Colors (light)
- background: #FAFAF9
- surface: #FFFFFF
- border: #E7E5E4
- text: #1C1917
- text-muted: #78716C
- accent: #1C1917 (charcoal)
- recording: #B4443C (muted red, used only for the recording state)

## Colors (dark)
- background: #121212
- surface: #1A1A1A
- border: #2A2A2A
- text: #EDEDED
- text-muted: #A3A3A3
- accent: #EDEDED
- recording: #D9645B

Check contrast for every text and background pair. Aim for WCAG AA at least.

## Type
- Interface font: Inter. Mono for the key hint: system monospace.
- Sizes: 12, 14, 16, 20, 24. Weights: 400, 500, 600.

## Spacing and shape
- Spacing scale: 4, 8, 12, 16, 24, 32, 48.
- Radius: 6 for controls, 12 for the command bar.
- Borders are 1px. Shadows are one soft, low shadow for the floating command bar only.

## Motion
- 150 to 200 ms, ease-out. Fade for new elements. A slow subtle pulse on the recording dot. Respect reduced motion.

## Layout
- Slim top bar: app name left, export and theme toggle right.
- Full-width canvas below.
- Command bar floating at bottom center, with mic button, text input and a small key hint beneath.
- Status pill above the command bar: Listening, Transcribing, Thinking, Done, or an error message.

## Copy
Plain and short. Examples: Hold Alt + Space to talk. Microphone access is blocked. Type your command instead. Could not understand that. Try rephrasing.

## Empty state
A blank canvas with three example commands shown in the command bar area, for instance: Draw a client, an API server and a database. Click one to run it.
```