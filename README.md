# VOLT DJ

A responsive, browser-based YouTube DJ console with a professional two-deck layout.

## Included

- Two independent decks with play, cue, sync, loop and beat-nudge controls
- YouTube URL loading with live embedded playback and metadata lookup
- Crossfader, channel levels and three-band EQ controls
- Parallel dynamic waveforms, hot cues, channel FX and a six-pad sampler
- Searchable track library with quick-load controls
- Acid, Cobalt and Ember colour themes, saved on the current device
- Desktop, tablet and mobile performance layouts
- Keyboard controls: `Space` for Deck A, `Shift + Space` for Deck B and `X` to centre the crossfader

## Local development

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

## Production builds

The standard build validates the Sites/Cloudflare-compatible output:

```bash
npm run build
```

For a Vercel deployment:

```bash
npm run build:vercel
```

The included `vercel.json` selects the Vercel build automatically when importing this repository.

## YouTube playback

Paste a public YouTube video URL into the source bar and load it to Deck A or B. The interface uses YouTube’s privacy-enhanced embedded player. Playback availability follows the video owner’s embedding permissions and YouTube’s normal browser restrictions.
