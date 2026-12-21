# The Last Noelle

A 16-bit, 80s slasher inspired scene that runs in the browser. Noelle, Ben and their dogs Pen and Arch are stuck in a castle ruin under a red eclipse, and Wick, a slasher with a candle for a head and a chainsaw in his hands, keeps putting the candles out.

![The Last Noelle](preview.png)

## Play

It opens on an old TV. Tap the knob until you reach channel 3, then push the tape into the VCR. Add `#skip` to the address to go straight to the game.

- **Drag** Noelle, Ben, Pen or Arch with a finger or mouse. Pull toward the edge of the screen to scroll. The others follow.
- **Light candles** by walking into them, or tapping one that's within reach. Enough burning at once opens the gate at the far right.
- **Run from Wick.** If he touches Noelle or Ben, it's back to the start. Lit candles slow him down because he stops to snuff them.
- **Drag a dog** into him to scare him off.
- **Drag Noelle or Ben** into him to hit him. He's knocked back and dazed for a moment, and they can swing again after a couple of seconds.
- **Get through the gate** to survive the night. He's faster every night.
- **Tap Noelle** (or the guitar button) to play Agilé (it must be Italian), her double-neck, for a riff that stuns him.
- **Tap Ben** (or the wig button) for a disguise. Wick can't recognize him, and stops to stare if he's close.
- **Tap a dog** to say hello. Drag empty ground to look around.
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
| `js/splash.js` | The TV and VCR opening |
| `js/main.js` | Input, behaviour, lighting and drawing |
