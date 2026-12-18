# The Last Noelle

A 16-bit, 80s slasher inspired scene that runs in the browser. Noelle, Ben and their dogs Pen and Arch are stuck in a castle ruin under a red eclipse, and somebody keeps putting the candles out.

![The Last Noelle](preview.png)

## Play

- **Drag** Noelle, Ben, Pen or Arch with a finger or mouse. The dogs follow their person.
- **Tap** any of them for a trick.
- **Tap** a candle, or walk someone past it, to light it.
- **Drag** someone into the hooded figure to chase him off.
- **Keyboard:** 1 to 4 picks a character, arrows or WASD move, Space does the trick.

Sound is off until you press the speaker button.

## Publish on GitHub Pages

Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

## Code

Plain HTML, CSS and JavaScript with no build step, libraries or image assets. Open `index.html` to run it.

| File | What it holds |
| --- | --- |
| `js/sprites.js` | Characters, dogs, palette and pixel font |
| `js/scene.js` | Backdrop and title lettering |
| `js/audio.js` | Generated music and sound effects |
| `js/main.js` | Input, behaviour, lighting and drawing |
