# The Last Noelle

A 16-bit, 80s slasher inspired scene that runs in the browser. Noelle, Ben and their dogs Pen and Arch are stuck in a castle ruin under a red eclipse, and somebody keeps putting the candles out.

![The Last Noelle](preview.png)

## Play

- **Drag** Noelle, Ben, Pen or Arch with a finger or mouse. Pull toward the edge of the screen to scroll. The others follow.
- **Light candles** by walking into them or tapping them. Enough burning at once opens the gate at the far right.
- **Run from the reaper.** If he touches Noelle or Ben, it's back to the start. Lit candles slow him down because he stops to snuff them.
- **Drag a dog** into him to scare him off.
- **Get through the gate** to survive the night. He's faster every night.
- **Tap** anyone for a trick. Drag empty ground to look around.
- **Keyboard:** 1 to 4 picks a character, arrows or WASD move, Space does the trick.

Sound starts with your first tap or key press. The speaker button mutes it and remembers your choice.

## Publish on GitHub Pages

Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

## Code

Plain HTML, CSS and JavaScript with no build step, libraries or image assets. Open `index.html` to run it.

| File | What it holds |
| --- | --- |
| `js/sprites.js` | Characters, dogs, palette and pixel font |
| `js/scene.js` | Backdrop and title lettering |
| `js/audio.js` | Music and SNES-style sound effects, all generated in code |
| `js/main.js` | Input, behaviour, lighting and drawing |
