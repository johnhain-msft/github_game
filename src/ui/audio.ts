/**
 * Chiptune audio engine — WebAudio only, zero assets, fully offline.
 * Square/triangle leads + triangle bass + noise percussion, driven by a text
 * note-DSL ("C4:2 -:1 E4:1" = note:beats, '-' = rest). Gesture-armed (browsers
 * block audio before a user gesture); every public call is safe before arming.
 * Mute persists in localStorage. Node-safe: no window access at module scope.
 */

type Wave = OscillatorType | "noise";

interface TrackDef {
  wave: Wave;
  gain: number;
  notes: string;
}
interface SongDef {
  bpm: number;
  tracks: TrackDef[];
}
interface NoteEvent {
  t: number;
  dur: number;
  freq: number;
}

const SEMI: Record<string, number> = {
  C: 0,
  "C#": 1,
  D: 2,
  "D#": 3,
  E: 4,
  F: 5,
  "F#": 6,
  G: 7,
  "G#": 8,
  A: 9,
  "A#": 10,
  B: 11,
};

function freqOf(note: string): number {
  const m = note.match(/^([A-G]#?)(\d)$/);
  if (!m) return 0;
  const n = SEMI[m[1]] + (parseInt(m[2], 10) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}

function parse(notes: string): { events: NoteEvent[]; length: number } {
  const events: NoteEvent[] = [];
  let t = 0;
  for (const tok of notes.trim().split(/\s+/)) {
    const [n, b] = tok.split(":");
    const dur = parseFloat(b ?? "1");
    if (n !== "-") events.push({ t, dur, freq: n === "x" ? -1 : freqOf(n) });
    t += dur;
  }
  return { events, length: t };
}

/**
 * LICENSING RULE: every track below is an ORIGINAL composition written for
 * this game, directly in the note-DSL. Never transcribe or approximate an
 * existing tune — "sounds close" is enough to infringe. If a melody starts
 * reminding you of something you know, rewrite it until it doesn't.
 */
const SONGS: Record<string, SongDef> = {
  title: {
    bpm: 92,
    tracks: [
      {
        wave: "square",
        gain: 0.05,
        notes:
          "E4:1 G4:1 B4:1 E5:2 D5:1 B4:1 G4:1 E4:1 G4:1 A4:1 B4:2 A4:1 G4:1 E4:1 " +
          "C5:2 B4:1 A4:1 B4:2 G4:2 A4:1 B4:1 C5:1 D5:1 E5:2 B4:2 E4:1 G4:1 B4:1 " +
          "E5:2 D5:1 B4:1 G4:1 A4:1 G4:1 E4:1 B3:2 E4:3",
      },
      {
        wave: "triangle",
        gain: 0.09,
        notes: "E2:4 C2:4 A1:4 B1:4 C2:4 A1:4 G1:4 B1:4 E2:4 C2:4 B1:4 E2:4",
      },
      {
        wave: "noise",
        gain: 0.018,
        notes:
          "x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:0.5 x:0.5 x:1 " +
          "x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:0.5 x:0.5 x:1 " +
          "x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:0.5 x:0.5 x:1",
      },
    ],
  },
  hub: {
    bpm: 104,
    tracks: [
      {
        wave: "square",
        gain: 0.045,
        notes:
          "G4:1 A4:1 B4:1 D5:1 B4:1 A4:1 G4:2 E4:1 G4:1 A4:2 G4:1 A4:1 B4:2 C5:1 " +
          "B4:1 A4:1 G4:1 A4:2 D5:2 B4:1 A4:1 G4:1 E4:1 G4:2 A4:2 G4:1 A4:1 B4:1 " +
          "D5:1 E5:1 D5:1 B4:2 A4:1 B4:1 A4:2 G4:4",
      },
      {
        wave: "triangle",
        gain: 0.09,
        notes:
          "G2:2 D2:2 E2:2 C2:2 G2:2 D2:2 C2:2 D2:2 C2:2 G2:2 A2:2 D2:2 E2:2 C2:2 " +
          "D2:2 D2:2 G2:2 D2:2 E2:2 C2:2 G2:2 C2:2 D2:2 G2:2",
      },
      {
        wave: "noise",
        gain: 0.012,
        notes:
          "-:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:0.5 x:0.5 " +
          "-:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:0.5 x:0.5 " +
          "-:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:1 -:1 x:0.5 x:0.5",
      },
    ],
  },
  home: {
    bpm: 76,
    tracks: [
      {
        wave: "square",
        gain: 0.06,
        notes:
          "C4:2 E4:2 G4:2 E4:2 A4:2 G4:2 E4:2 D4:2 F4:2 A4:2 G4:2 E4:2 D4:2 E4:2 " +
          "C4:3 -:1",
      },
      {
        wave: "triangle",
        gain: 0.08,
        notes: "C2:4 F2:4 A1:4 G1:4 F1:4 C2:4 G1:4 C2:4",
      },
    ],
  },
  world: {
    bpm: 120,
    tracks: [
      {
        wave: "square",
        gain: 0.05,
        notes:
          "A4:0.75 C5:0.25 E5:1 D5:0.5 C5:0.5 A4:1 G4:0.5 A4:0.5 C5:1 A4:1.5 -:0.5 " +
          "G4:0.75 B4:0.25 D5:1 E5:0.5 D5:0.5 B4:1 C5:0.5 B4:0.5 G4:1 A4:1.5 -:0.5 " +
          "E5:0.75 E5:0.25 E5:1 D5:0.5 C5:0.5 D5:1 C5:0.5 D5:0.5 E5:1 C5:1.5 -:0.5 " +
          "F5:0.75 E5:0.25 D5:1 C5:0.5 B4:0.5 C5:1 B4:0.5 A4:0.5 G4:1 A4:1.5 -:0.5 " +
          "A4:0.75 C5:0.25 E5:1 D5:0.5 C5:0.5 A4:1 G4:0.5 A4:0.5 C5:1 A4:1.5 -:0.5 " +
          "G4:0.75 B4:0.25 D5:1 E5:0.5 G5:0.5 E5:1 D5:0.5 C5:0.5 B4:1 A4:2",
      },
      {
        wave: "triangle",
        gain: 0.09,
        notes:
          "A2:1.5 E2:0.5 A2:1 E2:1 F2:1.5 C2:0.5 F2:1 C2:1 G2:1.5 D2:0.5 G2:1 D2:1 " +
          "A2:1.5 E2:0.5 A2:1 E3:1 C2:1.5 G2:0.5 C2:1 G2:1 F2:1.5 C2:0.5 F2:1 C2:1 " +
          "E2:1.5 B1:0.5 E2:1 B1:1 A1:1.5 E2:0.5 A1:1 A2:1 A2:1.5 E2:0.5 A2:1 E2:1 " +
          "F2:1.5 C2:0.5 F2:1 C2:1 G2:1.5 D2:0.5 G2:1 D2:1 A2:1.5 E2:0.5 A1:1 A1:1",
      },
      {
        wave: "noise",
        gain: 0.02,
        notes:
          "x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 x:0.5 -:0.5 x:0.5 " +
          "x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 " +
          "-:0.5 x:0.5 -:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.25 x:0.25 " +
          "x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 x:0.5 " +
          "-:0.5 x:0.5 x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 " +
          "x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 " +
          "x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 x:0.5 " +
          "-:0.5 x:0.5 x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.5 x:0.5",
      },
    ],
  },
  tense: {
    bpm: 112,
    tracks: [
      {
        wave: "square",
        gain: 0.045,
        notes:
          "A3:0.5 C4:0.5 E4:0.5 A4:1 G#4:0.5 E4:0.5 C4:0.5 B3:0.5 D4:0.5 F4:0.5 B4:1 " +
          "A4:0.5 F4:0.5 D4:0.5 C4:0.5 E4:0.5 G4:0.5 C5:1 B4:0.5 G4:0.5 E4:0.5 F4:0.5 " +
          "E4:0.5 D#4:0.5 E4:1 B3:0.5 C4:0.5 D4:0.5 A3:0.5 C4:0.5 E4:0.5 A4:1 G#4:0.5 " +
          "E4:0.5 C4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:1 B3:0.5 G#3:0.5 B3:0.5 A3:0.5 C4:0.5 " +
          "E4:0.5 A4:0.5 G#4:0.5 B4:0.5 A4:1 E4:0.5 C4:0.5 B3:0.5 G#3:0.5 A3:2",
      },
      {
        wave: "triangle",
        gain: 0.095,
        notes:
          "A1:2 A1:1 E2:1 F2:2 F2:1 C2:1 C2:2 C2:1 G2:1 F2:2 E2:1 D2:1 A1:2 A1:1 " +
          "E2:1 F2:2 F2:1 D2:1 B1:2 B1:1 F#2:1 E2:2 E2:1 A1:1",
      },
      {
        wave: "noise",
        gain: 0.022,
        notes:
          "x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 " +
          "x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 " +
          "x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 -:0.5 " +
          "x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 " +
          "x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.5 x:0.5 -:0.5 " +
          "x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5",
      },
    ],
  },
  foundry: {
    bpm: 112,
    tracks: [
      {
        wave: "square",
        gain: 0.048,
        notes:
          "D4:0.5 D4:0.5 F4:0.5 G4:0.5 A4:1 G4:0.5 F4:0.5 G4:0.5 E4:0.5 D4:1 -:0.5 " +
          "A3:0.5 C4:0.5 D4:0.5 F4:1 E4:0.5 D4:0.5 E4:0.5 C4:0.5 D4:1.5 F4:0.5 G4:0.5 " +
          "A4:0.5 B4:0.5 C5:1 B4:0.5 A4:0.5 G4:0.5 F4:0.5 G4:1 A4:0.5 G4:0.5 F4:0.5 " +
          "E4:0.5 D4:1 E4:0.5 F4:0.5 E4:0.5 C4:0.5 D4:1.5 D4:0.5 D4:0.5 F4:0.5 G4:0.5 " +
          "A4:1 G4:0.5 F4:0.5 G4:0.5 E4:0.5 D4:1 -:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 " +
          "D4:0.5 C4:0.5 D4:0.5 E4:0.5 D4:1.5 -:2.5",
      },
      {
        wave: "triangle",
        gain: 0.095,
        notes:
          "D2:0.5 D2:0.5 A1:0.5 D2:0.5 D2:1 C2:1 F2:0.5 F2:0.5 C2:0.5 F2:0.5 F2:1 " +
          "E2:1 G2:0.5 G2:0.5 D2:0.5 G2:0.5 G2:1 F2:1 A1:0.5 A1:0.5 E2:0.5 A1:0.5 " +
          "C2:1 D2:1 F2:0.5 F2:0.5 C2:0.5 F2:0.5 F2:1 E2:1 G2:0.5 G2:0.5 D2:0.5 G2:0.5 " +
          "G2:1 B1:1 D2:0.5 D2:0.5 A1:0.5 D2:0.5 D2:1 C2:1 A1:0.5 A1:0.5 E2:0.5 A1:0.5 " +
          "C2:1 D2:1 D2:0.5 D2:0.5 A1:0.5 D2:0.5 D2:1 C2:1 G2:0.5 G2:0.5 F2:0.5 E2:0.5 " +
          "D2:2",
      },
      {
        wave: "noise",
        gain: 0.021,
        notes:
          "x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 " +
          "x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 " +
          "x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.25 x:0.25 " +
          "x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 -:0.5 " +
          "x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 x:0.25 " +
          "x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 -:0.5 x:0.5 x:0.25 " +
          "x:0.25 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 -:0.5 " +
          "x:0.5 -:0.5",
      },
    ],
  },
  spire: {
    bpm: 96,
    tracks: [
      {
        wave: "square",
        gain: 0.04,
        notes:
          "A4:0.5 E5:0.5 C5:0.5 B4:0.5 G4:0.5 D5:0.5 B4:0.5 A4:0.5 F4:0.5 C5:0.5 " +
          "A4:0.5 G4:0.5 E4:1 G4:0.5 B4:0.5 A4:0.5 E5:0.5 C5:0.5 B4:0.5 D5:1 C5:0.5 " +
          "B4:0.5 G4:0.5 A4:1.5 E5:0.5 A5:0.5 E5:0.5 D5:0.5 C5:0.5 G5:0.5 D5:0.5 " +
          "C5:0.5 B4:0.5 F5:0.5 D5:0.5 B4:0.5 C5:1 E5:0.5 D5:0.5 C5:0.5 E5:0.5 A4:0.5 " +
          "C5:0.5 B4:1 G4:0.5 E4:0.5 F4:0.5 G4:1.5 A4:0.5 E5:0.5 C5:0.5 B4:0.5 G4:0.5 " +
          "D5:0.5 B4:0.5 A4:0.5 F4:0.5 C5:0.5 A4:0.5 G4:0.5 E4:1 F4:0.5 G4:0.5 A4:1.5 " +
          "-:0.5 E4:0.5 F4:0.5 G4:0.5 A4:2 -:2.5",
      },
      {
        wave: "triangle",
        gain: 0.09,
        notes:
          "A2:2 A2:1 G2:1 F2:2 F2:1 E2:1 D2:2 D2:1 E2:1 E2:2 G2:1 E2:1 A2:2 A2:1 " +
          "G2:1 F2:2 F2:1 D2:1 E2:2 E2:1 D2:1 C2:2 E2:1 E2:1 A2:2 A2:1 G2:1 F2:2 " +
          "F2:1 E2:1 D2:2 E2:1 E2:1",
      },
      {
        wave: "noise",
        gain: 0.014,
        notes:
          "-:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 " +
          "x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 " +
          "x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 " +
          "x:0.5 -:0.5 x:0.5 -:0.5 x:0.25 x:0.25 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5 " +
          "-:0.5 x:0.5 -:0.5 x:0.5 -:0.5 x:0.5",
      },
    ],
  },
  academy: {
    bpm: 108,
    tracks: [
      {
        wave: "square",
        gain: 0.045,
        notes:
          "C5:0.5 B4:0.5 G4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:1 G4:0.5 E4:0.5 D4:0.5 E4:0.5 " +
          "C4:1 E4:0.5 G4:0.5 C5:0.5 D5:0.5 E5:1 D5:0.5 C5:0.5 A4:0.5 B4:0.5 G4:1 " +
          "A4:0.5 B4:0.5 C5:1 G4:0.5 E4:0.5 D5:0.5 C5:0.5 B4:0.5 C5:0.5 D5:1 G4:1 " +
          "D5:0.5 C5:0.5 B4:0.5 C5:0.5 D5:1 E5:1 F5:0.5 E5:0.5 D5:0.5 C5:0.5 B4:1 " +
          "C5:0.5 D5:0.5 E5:1 C5:1 G4:0.5 A4:0.5 B4:1 C5:0.5 D5:0.5 C5:0.5 B4:0.5 " +
          "G4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:1 G4:0.5 E4:0.5 D4:0.5 E4:0.5 C4:1 E4:0.5 " +
          "G4:0.5 C5:0.5 D5:0.5 E5:1 D5:0.5 C5:0.5 G5:0.5 E5:0.5 C5:1 D5:0.5 B4:0.5 " +
          "C5:1",
      },
      {
        wave: "triangle",
        gain: 0.085,
        notes:
          "C2:1.5 G2:0.5 C2:1 G2:1 A1:1.5 E2:0.5 A1:1 E2:1 F2:1.5 C2:0.5 F2:1 C2:1 " +
          "G2:1.5 D2:0.5 G2:1 B1:1 G2:1.5 D2:0.5 G2:1 D2:1 C2:1.5 G2:0.5 C2:1 E2:1 " +
          "F2:1.5 C2:0.5 F2:1 C2:1 G2:1.5 G2:0.5 G1:1 G1:1 C2:1.5 G2:0.5 C2:1 G2:1 " +
          "A1:1.5 E2:0.5 A1:1 E2:1 F2:1.5 C2:0.5 F2:1 G2:1 C2:1.5 G2:0.5 C2:2",
      },
      {
        wave: "noise",
        gain: 0.017,
        notes:
          "x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 " +
          "x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 " +
          "-:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 x:0.25 x:0.25 x:0.5 " +
          "x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 " +
          "x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 " +
          "-:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 x:0.25 x:0.25 x:0.5 " +
          "x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 " +
          "x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 " +
          "-:0.5 x:0.5 x:0.75 x:0.25 -:0.5 x:0.5 x:0.75 x:0.25 x:0.25 x:0.25 x:0.5",
      },
    ],
  },
  citadel: {
    bpm: 126,
    tracks: [
      {
        wave: "square",
        gain: 0.05,
        notes:
          "E4:0.5 F4:0.5 E4:0.5 B3:0.5 E4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:1 F4:0.5 E4:0.5 " +
          "D4:0.5 C4:0.5 B3:1 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:1 A4:0.5 G4:0.5 F4:0.5 " +
          "G4:0.5 E4:1 D4:0.5 C4:0.5 B3:1 B4:0.5 C5:0.5 B4:0.5 F4:0.5 B4:0.5 D5:0.5 " +
          "C5:0.5 B4:0.5 A4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:1 A4:0.5 B4:0.5 C5:0.5 " +
          "D5:0.5 E5:1 D5:0.5 C5:0.5 B4:0.5 C5:0.5 A4:1 G4:0.5 F4:0.5 E4:1 E4:0.5 " +
          "F4:0.5 E4:0.5 B3:0.5 E4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:1 F4:0.5 E4:0.5 D4:0.5 " +
          "C4:0.5 B3:1 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5 " +
          "F4:1 F4:0.5 F4:0.5 E4:1",
      },
      {
        wave: "square",
        gain: 0.026,
        notes:
          "-:0.5 E3:0.5 F3:0.5 E3:0.5 B2:0.5 E3:0.5 G3:0.5 F3:0.5 E3:0.5 D3:1 F3:0.5 " +
          "E3:0.5 D3:0.5 C3:0.5 B2:1 E3:0.5 F3:0.5 G3:0.5 A3:0.5 B3:1 A3:0.5 G3:0.5 " +
          "F3:0.5 G3:0.5 E3:1 D3:0.5 C3:0.5 B2:1 B3:0.5 C4:0.5 B3:0.5 F3:0.5 B3:0.5 " +
          "D4:0.5 C4:0.5 B3:0.5 A3:1 C4:0.5 B3:0.5 A3:0.5 G3:0.5 F3:1 A3:0.5 B3:0.5 " +
          "C4:0.5 D4:0.5 E4:1 D4:0.5 C4:0.5 B3:0.5 C4:0.5 A3:1 G3:0.5 F3:0.5 E3:1 " +
          "E3:0.5 F3:0.5 E3:0.5 B2:0.5 E3:0.5 G3:0.5 F3:0.5 E3:0.5 D3:1 F3:0.5 E3:0.5 " +
          "D3:0.5 C3:0.5 B2:1 -:7.5",
      },
      {
        wave: "triangle",
        gain: 0.1,
        notes:
          "E2:0.5 E2:0.5 B1:0.5 E2:0.5 E2:0.5 D2:0.5 E2:0.5 E2:0.5 F2:0.5 F2:0.5 " +
          "C2:0.5 F2:0.5 F2:0.5 E2:0.5 D2:0.5 C2:0.5 E2:0.5 E2:0.5 B1:0.5 E2:0.5 " +
          "E2:0.5 D2:0.5 E2:0.5 E2:0.5 G2:0.5 G2:0.5 F2:0.5 E2:0.5 D2:0.5 D2:0.5 " +
          "B1:0.5 E2:0.5 B1:0.5 B1:0.5 F2:0.5 B1:0.5 B1:0.5 A1:0.5 B1:0.5 B1:0.5 " +
          "C2:0.5 C2:0.5 G2:0.5 C2:0.5 C2:0.5 B1:0.5 A1:0.5 G1:0.5 A1:0.5 A1:0.5 " +
          "E2:0.5 A1:0.5 A1:0.5 G1:0.5 A1:0.5 C2:0.5 B1:0.5 B1:0.5 F2:0.5 B1:0.5 " +
          "E2:0.5 E2:0.5 B1:0.5 E2:0.5 E2:0.5 E2:0.5 B1:0.5 E2:0.5 E2:0.5 D2:0.5 " +
          "E2:0.5 E2:0.5 F2:0.5 F2:0.5 C2:0.5 F2:0.5 F2:0.5 E2:0.5 D2:0.5 C2:0.5 " +
          "E2:0.5 E2:0.5 B1:0.5 E2:0.5 F2:0.5 F2:0.5 C2:0.5 F2:0.5 E2:0.5 E2:0.5 " +
          "B1:0.5 E2:0.5 E2:1 E2:1",
      },
      {
        wave: "noise",
        gain: 0.023,
        notes:
          "x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 x:0.5 " +
          "x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 " +
          "-:0.25 x:0.25 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 " +
          "x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 " +
          "x:0.25 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 " +
          "x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 " +
          "x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 x:0.25 x:0.25 " +
          "x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 " +
          "-:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 -:0.25 " +
          "x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 x:0.5 x:0.5 -:0.25 x:0.25 " +
          "x:0.5 x:0.5 x:0.5 x:0.5 -:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.5 " +
          "x:0.5 x:0.5",
      },
    ],
  },
  boss: {
    bpm: 140,
    tracks: [
      {
        wave: "square",
        gain: 0.05,
        notes:
          "D4:0.5 D4:0.5 F4:0.5 D4:0.5 G#4:0.5 G4:0.5 F4:0.5 D4:0.5 F4:0.5 G4:0.5 " +
          "A4:0.5 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 F4:0.5 D5:0.5 D5:0.5 F5:0.5 D5:0.5 " +
          "C5:0.5 A#4:0.5 A4:0.5 F4:0.5 G4:0.5 A4:0.5 A#4:0.5 G4:0.5 A4:1 -:0.5 A4:0.5 " +
          "D4:0.5 D4:0.5 F4:0.5 D4:0.5 G#4:0.5 G4:0.5 F4:0.5 D4:0.5 F4:0.5 G4:0.5 " +
          "A4:0.5 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 F4:0.5 D4:0.5 -:0.5 D4:0.5 F4:0.5 " +
          "E4:0.5 D4:0.5 C#4:0.5 D4:1 F4:1 A4:0.5 C#5:0.5 D5:1 -:0.5",
      },
      {
        wave: "square",
        gain: 0.03,
        notes:
          "-:0.25 D4:0.5 D4:0.5 F4:0.5 D4:0.5 G#4:0.5 G4:0.5 F4:0.5 D4:0.5 F4:0.5 " +
          "G4:0.5 A4:0.5 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 F4:0.5 D5:0.5 D5:0.5 F5:0.5 " +
          "D5:0.5 C5:0.5 A#4:0.5 A4:0.5 F4:0.5 G4:0.5 A4:0.5 A#4:0.5 G4:0.5 A4:1 " +
          "-:0.5 A4:0.5 D4:0.5 D4:0.5 F4:0.5 D4:0.5 G#4:0.5 G4:0.5 F4:0.5 D4:0.5 " +
          "F4:0.5 G4:0.5 A4:0.5 C5:0.5 A#4:0.5 A4:0.5 G4:0.5 F4:0.5 D4:0.5 -:0.5 " +
          "D4:0.5 F4:0.5 E4:0.5 D4:0.5 C#4:0.5 D4:1 F4:1 A4:0.5 C#5:0.5 D5:0.25 -:1.0",
      },
      {
        wave: "triangle",
        gain: 0.1,
        notes:
          "D2:0.5 D2:0.5 D2:0.5 D2:0.5 C2:0.5 C2:0.5 C2:0.5 C2:0.5 A#1:0.5 A#1:0.5 " +
          "A#1:0.5 A#1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:0.5 D2:0.5 D2:0.5 D2:0.5 D2:0.5 " +
          "F2:0.5 F2:0.5 F2:0.5 F2:0.5 G2:0.5 G2:0.5 G2:0.5 G2:0.5 A2:0.5 A2:0.5 " +
          "A1:0.5 A1:0.5 D2:0.5 D2:0.5 D2:0.5 D2:0.5 C2:0.5 C2:0.5 C2:0.5 C2:0.5 " +
          "A#1:0.5 A#1:0.5 A#1:0.5 A#1:0.5 A1:0.5 A1:0.5 A1:0.5 A1:0.5 D2:1 -:0.5 " +
          "D2:0.5 D2:0.5 E2:0.5 F2:0.5 G2:0.5 A1:1 C#2:1 D2:2",
      },
      {
        wave: "noise",
        gain: 0.025,
        notes:
          "x:0.5 -:0.5 x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 " +
          "-:0.5 x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5 " +
          "x:0.25 x:0.25 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5 x:0.25 " +
          "x:0.25 x:0.25 x:0.25 x:0.25 x:0.25 x:0.5 x:0.5 x:0.5 x:0.5 -:0.5 x:0.25 " +
          "x:0.25 x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5 x:0.25 x:0.25 " +
          "x:0.5 -:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5 x:0.25 x:0.25 x:0.5 " +
          "-:0.5 x:0.5 x:0.25 x:0.25 x:0.5 x:0.5 -:0.5 x:0.25 x:0.25 x:0.25 x:0.25 " +
          "x:0.25 x:0.25 x:0.5 x:0.5 x:0.5",
      },
    ],
  },
};

const JINGLES: Record<string, SongDef> = {
  win: {
    bpm: 150,
    tracks: [
      {
        wave: "square",
        gain: 0.06,
        notes: "C4:0.5 E4:0.5 G4:0.5 C5:1 G4:0.5 C5:2",
      },
      { wave: "triangle", gain: 0.09, notes: "C2:1.5 G2:1.5 C3:2" },
    ],
  },
  down: {
    bpm: 100,
    tracks: [
      { wave: "square", gain: 0.05, notes: "E4:0.75 D#4:0.75 D4:0.75 C#4:1.5" },
      { wave: "triangle", gain: 0.08, notes: "A1:2 G#1:2" },
    ],
  },
  levelup: {
    bpm: 160,
    tracks: [
      {
        wave: "square",
        gain: 0.06,
        notes: "G4:0.33 A4:0.33 B4:0.33 C5:0.33 D5:0.33 E5:0.66 G5:1.4",
      },
    ],
  },
  trophy: {
    bpm: 140,
    tracks: [
      {
        wave: "square",
        gain: 0.055,
        notes: "C5:0.5 G4:0.25 C5:0.5 E5:1 C5:0.5 E5:0.5 G5:1.6",
      },
      { wave: "triangle", gain: 0.08, notes: "C3:1 G2:1 C3:2" },
    ],
  },
};

class Chiptune {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private armed = false;
  private muted = false;
  private want: string | null = null;
  private playing: string | null = null;
  private loopTimer: number | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private songNodes: AudioNode[] = [];

  init(): void {
    if (typeof window === "undefined") return;
    this.muted = localStorage.getItem("pts.mute") === "1";
    const arm = () => {
      if (this.armed) return;
      this.armed = true;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate / 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      if (this.want) this.startSong(this.want);
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
    window.addEventListener("pointerdown", arm);
    window.addEventListener("keydown", arm);
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== "undefined")
      localStorage.setItem("pts.mute", this.muted ? "1" : "0");
    if (this.master) this.master.gain.value = this.muted ? 0 : 1;
    return this.muted;
  }

  /** request a looping track; safe pre-gesture (queued until armed) */
  play(song: string): void {
    this.want = song;
    if (!this.armed || !this.ctx) return;
    if (this.playing === song) return;
    this.startSong(song);
  }

  private stopSong(): void {
    if (this.loopTimer !== null) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    for (const n of this.songNodes) {
      try {
        (n as OscillatorNode).stop?.();
      } catch {
        /* already stopped */
      }
      n.disconnect();
    }
    this.songNodes = [];
    this.playing = null;
  }

  private startSong(name: string): void {
    if (!this.ctx || !this.master) return;
    this.stopSong();
    const def = SONGS[name];
    if (!def) return;
    this.playing = name;
    const scheduleOnce = (at: number): number => {
      const spb = 60 / def.bpm;
      let longest = 0;
      for (const tr of def.tracks) {
        const { events, length } = parse(tr.notes);
        longest = Math.max(longest, length * spb);
        for (const e of events)
          this.voice(
            tr.wave,
            tr.gain,
            e.freq,
            at + e.t * spb,
            e.dur * spb * 0.92,
            true,
          );
      }
      return longest;
    };
    const loop = () => {
      if (!this.ctx || this.playing !== name) return;
      const dur = scheduleOnce(this.ctx.currentTime + 0.05);
      this.loopTimer = window.setTimeout(loop, dur * 1000 - 30);
    };
    loop();
  }

  jingle(name: string): void {
    if (!this.ctx || !this.master) return;
    const def = JINGLES[name];
    if (!def) return;
    const was = this.playing;
    this.stopSong();
    const spb = 60 / def.bpm;
    let longest = 0;
    for (const tr of def.tracks) {
      const { events, length } = parse(tr.notes);
      longest = Math.max(longest, length * spb);
      for (const e of events)
        this.voice(
          tr.wave,
          tr.gain,
          e.freq,
          this.ctx.currentTime + 0.02 + e.t * spb,
          e.dur * spb * 0.95,
          false,
        );
    }
    if (was)
      window.setTimeout(
        () => this.armed && this.want === was && this.play(was),
        longest * 1000 + 150,
      );
  }

  private voice(
    wave: Wave,
    gain: number,
    freq: number,
    at: number,
    dur: number,
    track: boolean,
  ): void {
    if (!this.ctx || !this.master) return;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.012);
    g.gain.setValueAtTime(gain, at + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, at + dur);
    g.connect(this.master);
    let src: AudioScheduledSourceNode;
    if (wave === "noise" || freq === -1) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      s.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 2600;
      s.connect(f);
      f.connect(g);
      src = s;
    } else {
      const o = this.ctx.createOscillator();
      o.type = wave as OscillatorType;
      o.frequency.setValueAtTime(freq, at);
      o.connect(g);
      src = o;
    }
    src.start(at);
    src.stop(at + dur + 0.02);
    if (track) this.songNodes.push(src, g);
  }

  /** one-shot SFX voices, case-switched by verb */
  sfx(name: string): void {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime + 0.01;
    const blip = (
      f0: number,
      f1: number,
      dur: number,
      wave: OscillatorType = "square",
      gain = 0.05,
    ) => {
      if (!this.ctx || !this.master) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    };
    const hiss = (dur: number, freq: number, gain = 0.04) => {
      if (!this.ctx || !this.master || !this.noiseBuf) return;
      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.02);
    };
    switch (name) {
      case "jump":
        blip(320, 660, 0.12);
        break;
      case "land":
        hiss(0.06, 500, 0.03);
        break;
      case "coin":
        blip(1100, 1700, 0.09, "square", 0.045);
        break;
      case "hurt":
        blip(300, 90, 0.25, "sawtooth", 0.06);
        break;
      case "stomp":
        blip(500, 140, 0.12, "square", 0.06);
        hiss(0.1, 900, 0.04);
        break;
      case "door":
        blip(200, 420, 0.18, "triangle", 0.06);
        break;
      case "sign":
        blip(700, 900, 0.05, "triangle", 0.035);
        break;
      case "type":
        blip(900 + Math.random() * 300, 700, 0.025, "square", 0.015);
        break;
      case "enter":
        blip(520, 760, 0.07, "square", 0.035);
        break;
      case "error":
        blip(220, 110, 0.18, "sawtooth", 0.05);
        break;
      case "objective":
        blip(660, 1320, 0.16, "square", 0.055);
        break;
      case "attack":
        blip(180, 60, 0.3, "sawtooth", 0.07);
        hiss(0.18, 700, 0.05);
        break;
      case "checkpoint":
        blip(540, 1080, 0.14, "triangle", 0.05);
        break;
      case "craft":
        blip(440, 880, 0.1, "triangle", 0.05);
        blip(880, 1320, 0.12, "triangle", 0.04);
        break;
      case "click":
        blip(800, 600, 0.03, "square", 0.025);
        break;
      case "unlock":
        blip(523, 1046, 0.2, "square", 0.05);
        break;
      default:
        blip(600, 600, 0.05);
    }
  }
}

export const audio = new Chiptune();
