"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Side = "A" | "B";
type Theme = "acid" | "cobalt" | "ember";

type Track = {
  id: number;
  title: string;
  artist: string;
  bpm: number;
  key: string;
  duration: number;
  source: string;
  energy: number;
  videoId?: string;
};

type DeckState = {
  track: Track;
  playing: boolean;
  synced: boolean;
  loop: boolean;
  activeCue: number;
};

const TRACKS: Track[] = [
  { id: 1, title: "Night Circuit", artist: "Nova Relay", bpm: 128, key: "8A", duration: 244, source: "YouTube", energy: 5 },
  { id: 2, title: "Afterglow", artist: "Sable Coast", bpm: 124, key: "9A", duration: 218, source: "YouTube", energy: 4 },
  { id: 3, title: "Pressure System", artist: "Kinetic Dept.", bpm: 130, key: "7A", duration: 276, source: "YouTube", energy: 5 },
  { id: 4, title: "Chrome Hearts", artist: "Mirage Club", bpm: 122, key: "10B", duration: 232, source: "YouTube", energy: 3 },
  { id: 5, title: "Low Light", artist: "District Vale", bpm: 126, key: "8B", duration: 255, source: "YouTube", energy: 4 },
  { id: 6, title: "Signal Bloom", artist: "Analog Youth", bpm: 120, key: "11A", duration: 286, source: "YouTube", energy: 3 },
  { id: 7, title: "Static Motion", artist: "Frame Shift", bpm: 132, key: "6A", duration: 209, source: "YouTube", energy: 5 },
  { id: 8, title: "Neon Memory", artist: "Soft Focus", bpm: 118, key: "12B", duration: 267, source: "YouTube", energy: 2 },
];

const THEMES: { id: Theme; label: string }[] = [
  { id: "acid", label: "Acid" },
  { id: "cobalt", label: "Cobalt" },
  { id: "ember", label: "Ember" },
];

const SAMPLE_LABELS = ["AIR", "RISE", "HIT", "VOX", "SNARE", "DROP"];

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

function extractVideoId(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0];
    if (url.pathname.startsWith("/shorts/")) return url.pathname.split("/")[2];
    if (url.pathname.startsWith("/embed/")) return url.pathname.split("/")[2];
    return url.searchParams.get("v") ?? "";
  } catch {
    return "";
  }
}

function Waveform({
  seed,
  compact = false,
  playing = false,
}: {
  seed: number;
  compact?: boolean;
  playing?: boolean;
}) {
  const bars = useMemo(
    () =>
      Array.from({ length: compact ? 42 : 88 }, (_, index) => {
        const wave = Math.sin((index + seed * 4) * 0.71) * 20;
        const pulse = Math.cos((index + seed) * 0.23) * 15;
        return Math.max(18, Math.min(94, 48 + wave + pulse + ((index * seed) % 19)));
      }),
    [compact, seed],
  );

  return (
    <div className={`waveform ${compact ? "waveformCompact" : ""} ${playing ? "isLive" : ""}`} aria-hidden="true">
      <div className="waveBars">
        {bars.map((height, index) => (
          <span
            className={index % 7 === 0 ? "waveAccent" : ""}
            key={index}
            style={{ height: `${height}%`, animationDelay: `${(index % 12) * -0.08}s` }}
          />
        ))}
      </div>
      <i className="playhead" />
    </div>
  );
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="meterWrap">
      <span className="srOnly">{label}</span>
      <div className="meter" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => (
          <i className={index < value ? "meterOn" : ""} key={index} />
        ))}
      </div>
    </div>
  );
}

function Deck({
  side,
  state,
  position,
  effectiveVolume,
  onTogglePlay,
  onCue,
  onSync,
  onLoop,
  onNudge,
}: {
  side: Side;
  state: DeckState;
  position: number;
  effectiveVolume: number;
  onTogglePlay: () => void;
  onCue: (cue: number) => void;
  onSync: () => void;
  onLoop: () => void;
  onNudge: (amount: number) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const sendPlayerCommand = (func: string, args: (number | string)[] = []) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "*",
    );
  };

  useEffect(() => {
    if (!state.track.videoId) return;
    sendPlayerCommand(state.playing ? "playVideo" : "pauseVideo");
  }, [state.playing, state.track.videoId]);

  useEffect(() => {
    if (!state.track.videoId) return;
    sendPlayerCommand("setVolume", [Math.round(effectiveVolume * 100)]);
  }, [effectiveVolume, state.track.videoId]);

  return (
    <section className={`deck deck${side}`} aria-label={`Deck ${side}`}>
      <div className="deckHeader">
        <span className="deckBadge">DECK {side}</span>
        <div className="trackIdentity">
          <strong>{state.track.title}</strong>
          <span>{state.track.artist}</span>
        </div>
        <div className="trackStats">
          <b>{state.track.bpm}</b>
          <span>BPM</span>
        </div>
        <div className="keyBadge">{state.track.key}</div>
      </div>

      <div className="deckBody">
        <div className="platterColumn">
          <button
            className={`platter ${state.playing ? "spinning" : ""}`}
            onClick={onTogglePlay}
            aria-label={`${state.playing ? "Pause" : "Play"} deck ${side}`}
          >
            <span className="platterRing" />
            <span className="platterLabel">
              <b>{state.track.bpm}</b>
              <small>{state.playing ? "LIVE" : "READY"}</small>
            </span>
          </button>
          <div className="timeReadout">
            <span>{formatTime(position)}</span>
            <small>−{formatTime(Math.max(0, state.track.duration - position))}</small>
          </div>
        </div>

        <div className="deckPerformance">
          <Waveform seed={state.track.id + (side === "A" ? 1 : 9)} compact playing={state.playing} />

          {state.track.videoId ? (
            <div className="videoWindow">
              <iframe
                ref={iframeRef}
                src={`https://www.youtube-nocookie.com/embed/${state.track.videoId}?enablejsapi=1&controls=0&playsinline=1`}
                title={`${state.track.title} video player`}
                allow="autoplay; encrypted-media; picture-in-picture"
                onLoad={() => sendPlayerCommand("setVolume", [Math.round(effectiveVolume * 100)])}
              />
              <span>LIVE VIDEO</span>
            </div>
          ) : (
            <div className="cueGrid" aria-label={`Hot cues for deck ${side}`}>
              {[1, 2, 3, 4].map((cue) => (
                <button
                  className={state.activeCue === cue ? "activeCue" : ""}
                  key={cue}
                  onClick={() => onCue(cue)}
                  aria-pressed={state.activeCue === cue}
                >
                  <span>HOT CUE</span>
                  <b>0{cue}</b>
                </button>
              ))}
            </div>
          )}

          <div className="transport">
            <button className="cueButton" onClick={() => onCue(1)}>CUE</button>
            <button className="playButton" onClick={onTogglePlay}>
              {state.playing ? "Ⅱ" : "▶"}
              <span>{state.playing ? "PAUSE" : "PLAY"}</span>
            </button>
            <button className={state.synced ? "controlActive" : ""} onClick={onSync}>SYNC</button>
            <button className={state.loop ? "controlActive" : ""} onClick={onLoop}>LOOP 4</button>
          </div>

          <div className="nudgeControls">
            <button onClick={() => onNudge(-4)} aria-label={`Nudge deck ${side} backward`}>−</button>
            <span>BEAT NUDGE</span>
            <button onClick={() => onNudge(4)} aria-label={`Nudge deck ${side} forward`}>+</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Mixer({
  crossfade,
  volumes,
  onCrossfade,
  onVolume,
}: {
  crossfade: number;
  volumes: Record<Side, number>;
  onCrossfade: (value: number) => void;
  onVolume: (side: Side, value: number) => void;
}) {
  return (
    <section className="mixer" id="mixer" aria-label="Mixer">
      <div className="mixerTop">
        <span>MIXER</span>
        <Meter value={10} label="Master output" />
      </div>
      <div className="eqBank">
        {(["A", "B"] as Side[]).map((side) => (
          <div className="channel" key={side}>
            <div className="channelLabel">CH {side}</div>
            {["HI", "MID", "LOW"].map((label, index) => (
              <label className="knob" key={label}>
                <span>{label}</span>
                <input type="range" min="0" max="100" defaultValue={index === 1 ? 55 : 50} aria-label={`${label} channel ${side}`} />
              </label>
            ))}
            <label className="channelFader">
              <span>VOL</span>
              <input
                type="range"
                min="0"
                max="100"
                value={volumes[side]}
                onChange={(event) => onVolume(side, Number(event.target.value))}
                aria-label={`Volume channel ${side}`}
              />
            </label>
          </div>
        ))}
      </div>
      <div className="crossfader">
        <div className="crossLabels"><span>A</span><b>CROSSFADE</b><span>B</span></div>
        <input
          type="range"
          min="0"
          max="100"
          value={crossfade}
          onChange={(event) => onCrossfade(Number(event.target.value))}
          aria-label="Crossfader"
        />
      </div>
    </section>
  );
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>("acid");
  const [decks, setDecks] = useState<Record<Side, DeckState>>({
    A: { track: TRACKS[0], playing: false, synced: false, loop: false, activeCue: 1 },
    B: { track: TRACKS[1], playing: false, synced: false, loop: false, activeCue: 2 },
  });
  const [positions, setPositions] = useState<Record<Side, number>>({ A: 94, B: 48 });
  const [volumes, setVolumes] = useState<Record<Side, number>>({ A: 82, B: 78 });
  const [crossfade, setCrossfade] = useState(50);
  const [search, setSearch] = useState("");
  const [libraryMode, setLibraryMode] = useState<"all" | "sets" | "recent">("all");
  const [activeSamples, setActiveSamples] = useState<string[]>([]);
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceStatus, setSourceStatus] = useState("Paste a YouTube link to load a live video deck.");
  const [fx, setFx] = useState<Record<Side, boolean>>({ A: true, B: false });

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("volt-dj-theme") as Theme | null;
    if (savedTheme && THEMES.some((item) => item.id === savedTheme)) setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("volt-dj-theme", theme);
  }, [theme]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPositions((current) => {
        const next = { ...current };
        (["A", "B"] as Side[]).forEach((side) => {
          if (decks[side].playing) {
            const limit = decks[side].track.duration;
            next[side] = next[side] + 1 >= limit ? 0 : next[side] + 1;
          }
        });
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [decks]);

  useEffect(() => {
    const handleKeys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (event.code === "Space") {
        event.preventDefault();
        const side: Side = event.shiftKey ? "B" : "A";
        setDecks((current) => ({
          ...current,
          [side]: { ...current[side], playing: !current[side].playing },
        }));
      }
      if (event.key.toLowerCase() === "x") setCrossfade(50);
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, []);

  const filteredTracks = useMemo(() => {
    const term = search.toLowerCase().trim();
    let tracks = TRACKS;
    if (libraryMode === "sets") tracks = TRACKS.filter((track) => track.energy >= 4);
    if (libraryMode === "recent") tracks = TRACKS.slice(0, 4);
    if (!term) return tracks;
    return tracks.filter((track) =>
      `${track.title} ${track.artist} ${track.bpm} ${track.key}`.toLowerCase().includes(term),
    );
  }, [libraryMode, search]);

  const effectiveVolume = {
    A: (volumes.A / 100) * (crossfade <= 50 ? 1 : (100 - crossfade) / 50),
    B: (volumes.B / 100) * (crossfade >= 50 ? 1 : crossfade / 50),
  };

  const patchDeck = (side: Side, patch: Partial<DeckState>) => {
    setDecks((current) => ({ ...current, [side]: { ...current[side], ...patch } }));
  };

  const loadTrack = (side: Side, track: Track) => {
    setDecks((current) => ({
      ...current,
      [side]: { ...current[side], track, playing: false, activeCue: 1 },
    }));
    setPositions((current) => ({ ...current, [side]: 0 }));
    setSourceStatus(`${track.title} loaded to Deck ${side}.`);
  };

  const loadSource = async (side: Side) => {
    const videoId = extractVideoId(sourceUrl);
    if (!videoId) {
      setSourceStatus("That does not look like a valid YouTube video link.");
      return;
    }

    setSourceStatus(`Loading YouTube metadata for Deck ${side}…`);
    let title = `YouTube selection · ${videoId.slice(0, 7)}`;
    let artist = "Live YouTube source";
    try {
      const response = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(sourceUrl)}&format=json`,
      );
      if (response.ok) {
        const data = (await response.json()) as { title?: string; author_name?: string };
        title = data.title ?? title;
        artist = data.author_name ?? artist;
      }
    } catch {
      // The deck still works with the video ID when metadata is unavailable.
    }

    loadTrack(side, {
      id: Date.now(),
      title,
      artist,
      bpm: 128,
      key: "8A",
      duration: 360,
      source: "YouTube Live",
      energy: 4,
      videoId,
    });
    setSourceUrl("");
  };

  const triggerSample = (label: string) => {
    setActiveSamples((current) => [...current.filter((item) => item !== label), label]);
    window.setTimeout(
      () => setActiveSamples((current) => current.filter((item) => item !== label)),
      280,
    );
  };

  return (
    <main className="appShell">
      <header className="topbar">
        <div className="brand">
          <span className="brandMark">V</span>
          <div><strong>VOLT</strong><b>DJ</b></div>
        </div>
        <div className="sessionInfo">
          <i />
          <span>SESSION</span>
          <strong>YOUTUBE MIX 01</strong>
        </div>
        <div className="masterStatus">
          <span>MASTER</span>
          <Meter value={9} label="Master output level" />
          <b>−3.2</b>
        </div>
        <div className="themeSwitcher" aria-label="Colour theme">
          {THEMES.map((item) => (
            <button
              aria-pressed={theme === item.id}
              className={theme === item.id ? "themeActive" : ""}
              key={item.id}
              onClick={() => setTheme(item.id)}
            >
              <i className={`themeDot ${item.id}`} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </header>

      <section className="sourceBar" aria-label="YouTube source loader">
        <div className="sourceLabel">
          <span className="sourceIcon">▶</span>
          <div><b>YOUTUBE SOURCE</b><small>{sourceStatus}</small></div>
        </div>
        <div className="sourceInput">
          <input
            value={sourceUrl}
            onChange={(event) => setSourceUrl(event.target.value)}
            placeholder="Paste youtube.com/watch?v=…"
            aria-label="YouTube video URL"
          />
          <button onClick={() => loadSource("A")}>LOAD A</button>
          <button onClick={() => loadSource("B")}>LOAD B</button>
        </div>
      </section>

      <div className="console" id="decks">
        <div className="decksGrid">
          <Deck
            side="A"
            state={decks.A}
            position={positions.A}
            effectiveVolume={effectiveVolume.A}
            onTogglePlay={() => patchDeck("A", { playing: !decks.A.playing })}
            onCue={(cue) => patchDeck("A", { activeCue: cue })}
            onSync={() => patchDeck("A", { synced: !decks.A.synced })}
            onLoop={() => patchDeck("A", { loop: !decks.A.loop })}
            onNudge={(amount) => setPositions((current) => ({ ...current, A: Math.max(0, current.A + amount) }))}
          />
          <Mixer
            crossfade={crossfade}
            volumes={volumes}
            onCrossfade={setCrossfade}
            onVolume={(side, value) => setVolumes((current) => ({ ...current, [side]: value }))}
          />
          <Deck
            side="B"
            state={decks.B}
            position={positions.B}
            effectiveVolume={effectiveVolume.B}
            onTogglePlay={() => patchDeck("B", { playing: !decks.B.playing })}
            onCue={(cue) => patchDeck("B", { activeCue: cue })}
            onSync={() => patchDeck("B", { synced: !decks.B.synced })}
            onLoop={() => patchDeck("B", { loop: !decks.B.loop })}
            onNudge={(amount) => setPositions((current) => ({ ...current, B: Math.max(0, current.B + amount) }))}
          />
        </div>

        <section className="masterWave" aria-label="Master waveforms">
          <div className="waveMeta"><span>DECK A · {decks.A.track.title}</span><b>01:32</b></div>
          <Waveform seed={decks.A.track.id} playing={decks.A.playing} />
          <Waveform seed={decks.B.track.id + 11} playing={decks.B.playing} />
          <div className="waveMeta"><span>DECK B · {decks.B.track.title}</span><b>02:08</b></div>
        </section>

        <div className="performanceGrid" id="fx">
          <section className="fxRack">
            <div className="sectionHeading"><span>CHANNEL FX</span><b>PERFORMANCE</b></div>
            {(["A", "B"] as Side[]).map((side) => (
              <div className="fxChannel" key={side}>
                <span>DECK {side}</span>
                <button className={fx[side] ? "fxOn" : ""} onClick={() => setFx((current) => ({ ...current, [side]: !current[side] }))}>
                  {fx[side] ? "ON" : "OFF"}
                </button>
                <select aria-label={`Effect for deck ${side}`} defaultValue={side === "A" ? "Echo" : "Reverb"}>
                  <option>Echo</option>
                  <option>Reverb</option>
                  <option>Flanger</option>
                  <option>Filter</option>
                </select>
                <label>
                  <span>DEPTH</span>
                  <input type="range" min="0" max="100" defaultValue={side === "A" ? 62 : 38} aria-label={`Effect depth deck ${side}`} />
                </label>
              </div>
            ))}
          </section>

          <section className="sampler">
            <div className="sectionHeading"><span>SAMPLER</span><b>BANK A</b></div>
            <div className="sampleGrid">
              {SAMPLE_LABELS.map((label, index) => (
                <button
                  className={activeSamples.includes(label) ? "sampleActive" : ""}
                  onClick={() => triggerSample(label)}
                  key={label}
                >
                  <small>0{index + 1}</small>
                  <b>{label}</b>
                  <Waveform seed={index + 3} compact />
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="library" id="library">
          <div className="libraryHeader">
            <div>
              <span className="eyebrow">MUSIC LIBRARY</span>
              <h1>Find the next move.</h1>
            </div>
            <div className="libraryTools">
              <div className="libraryTabs" role="group" aria-label="Library view">
                {(["all", "sets", "recent"] as const).map((mode) => (
                  <button
                    key={mode}
                    className={libraryMode === mode ? "tabActive" : ""}
                    onClick={() => setLibraryMode(mode)}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <label className="searchBox">
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tracks, BPM or key"
                  aria-label="Search music library"
                />
              </label>
            </div>
          </div>

          <div className="trackTable" role="table" aria-label="Music library">
            <div className="trackRow trackHead" role="row">
              <span>#</span><span>TITLE</span><span>ARTIST</span><span>BPM</span><span>KEY</span><span>TIME</span><span>ENERGY</span><span>LOAD</span>
            </div>
            {filteredTracks.map((track, index) => (
              <div className="trackRow" role="row" key={track.id}>
                <span className="trackNumber">{String(index + 1).padStart(2, "0")}</span>
                <span className="trackTitle">
                  <i />
                  <span><b>{track.title}</b><small>{track.source}</small></span>
                </span>
                <span>{track.artist}</span>
                <span className="monoValue">{track.bpm}</span>
                <span className="keyValue">{track.key}</span>
                <span className="monoValue">{formatTime(track.duration)}</span>
                <span className="energy">{Array.from({ length: 5 }, (_, item) => <i className={item < track.energy ? "energyOn" : ""} key={item} />)}</span>
                <span className="loadButtons">
                  <button onClick={() => loadTrack("A", track)}>A</button>
                  <button onClick={() => loadTrack("B", track)}>B</button>
                </span>
              </div>
            ))}
          </div>
          <div className="libraryFooter">
            <span>{filteredTracks.length} TRACKS</span>
            <span>SPACE: PLAY A · SHIFT + SPACE: PLAY B · X: CENTRE FADER</span>
            <span>AUTOMIX OFF</span>
          </div>
        </section>
      </div>

      <nav className="mobileDock" aria-label="Mobile console navigation">
        <a href="#decks"><span>◉</span>DECKS</a>
        <a href="#mixer"><span>≋</span>MIXER</a>
        <a href="#fx"><span>✦</span>FX</a>
        <a href="#library"><span>⌕</span>LIBRARY</a>
      </nav>
    </main>
  );
}
