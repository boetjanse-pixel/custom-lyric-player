[README.md](https://github.com/user-attachments/files/35840689/README.md)
# Custom Lyrics Player 🎵

A fullscreen lyrics player for Spotify, built as a [Spicetify](https://spicetify.app/) extension.

Custom Lyrics Player brings the currently playing track and its lyrics to the center of the screen, with animated lyric-line transitions, karaoke-style word highlighting, and built-in playback controls.

![Custom Lyrics Player preview](preview.png)

## Features

- **Fullscreen lyrics view** — open the player with the star button near Spotify's shuffle control, or press `L`.
- **Synchronized lyric lines** — retrieves timed lyric lines from Spotify's lyrics service.
- **Karaoke-style word highlighting** — highlights the current word when word-level timing data is available. If Spotify only provides line-level timing, word timings are estimated across the line.
- **Animated lyric transitions** — the upcoming line slides upward into the current position while the previous line moves into the past position.
- **Playback controls** — play/pause, previous track, next track, shuffle, and repeat.
- **Progress and volume controls** — seek through the current track and adjust playback volume.
- **Track information** — displays the track title, artist, and album artwork.
- **Up Next preview** — shows the next queued track near the end of the current song when queue information is available.
- **Keyboard shortcuts** — press `L` to toggle the player and `Esc` to close it.

## Requirements

- Spotify Desktop
- [Spicetify](https://spicetify.app/)

This is a community-made extension and is not affiliated with or endorsed by Spotify or Spicetify.

## Installation

### Manual installation

1. Download `custom-lyrics-player.js` from this repository.
2. Copy it into your Spicetify Extensions folder:
   - **macOS / Linux:** `~/.config/spicetify/Extensions/`
   - **Windows:** `%appdata%\spicetify\Extensions\`
3. Enable the extension:

   ```bash
   spicetify config extensions custom-lyrics-player.js
   spicetify apply
   ```
4. Restart Spotify if the extension does not appear immediately.

### From Spicetify Marketplace

Once the repository has been discovered and listed by Marketplace:

1. Open **Marketplace** in Spotify.
2. Go to **Extensions**.
3. Search for **Custom Lyrics Player**.
4. Open its listing and select **Install**.

## Usage

- Click the star button near Spotify's shuffle control to open the lyrics player.
- Press `L` to open or close the player.
- Move the mouse to reveal the close button and player controls.
- Press `Esc` to close the player.

## Lyrics timing

Lyrics are requested through Spotify's lyrics service using Spicetify's `CosmosAsync` API. Availability and timing depend on the track and the data Spotify provides. Some tracks include detailed word timing; when only line-level timing is available, the extension estimates the timing of individual words. Word highlighting may therefore not be perfectly synchronized for every track.

## Troubleshooting

- **The star button is missing:** check that the extension is enabled, run `spicetify apply`, and restart Spotify.
- **Lyrics do not appear:** try another track. Not every track has synchronized lyrics available.
- **The star button is misplaced:** Spotify may change its player controls or internal element labels, so its position may need an update for that Spotify version.

To inspect errors, open Spotify's developer tools and check the Console for messages beginning with `[Custom Lyrics Player]`.

## Credits

Created by the owner of this repository. Bug reports and contributions are welcome.

## License

No license has been selected yet. Until a license is added, do not assume that others may copy, modify, or redistribute this project.
