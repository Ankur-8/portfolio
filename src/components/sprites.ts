import type { Sprite } from "./PixelArt";

// Shared colors. The outline follows the theme; the rest are fixed so the
// art looks the same in light and dark mode.
const k = "var(--px-outline)";
const gold = "#ffc93c";
const goldDark = "#d99a00";
const mint = "#2fc28f";
const mintDark = "#1d8a66";
const pink = "#ff6b8b";
const white = "#fffaf0";

/** 16x16 avatar: a developer peeking over a laptop. */
export const avatar: Sprite = {
  rows: [
    ".....kkkkkk.....",
    "....khhhhhhk....",
    "...khhhhhhhhk...",
    "...khhhhhhhhk...",
    "...khsssssshk...",
    "...kssssssssk...",
    "...kskksskksk...",
    "...kssssssssk...",
    "...kssskksssk...",
    "....kssssssk....",
    ".....kkSSkk.....",
    "...kkttttttkk...",
    "..kttttttttttk..",
    ".kLLLLLLLLLLLLk.",
    ".kLLLLLgLLLLLLk.",
    ".kkkkkkkkkkkkkk.",
  ],
  palette: {
    k,
    h: "#3b2a20",
    s: "#e0a57a",
    S: "#c4835a",
    t: mint,
    L: "#5c6178",
    g: gold,
  },
};

export const heart: Sprite = {
  rows: [
    ".kk.kk..",
    "kwpkppk.",
    "kpppppk.",
    "kpppppk.",
    ".kpppk..",
    "..kpk...",
    "...k....",
    "........",
  ],
  palette: { k, p: pink, w: white },
};

export const briefcase: Sprite = {
  rows: [
    "..kkkk..",
    "..k..k..",
    "kkkkkkkk",
    "kbbbbbbk",
    "kkkggkkk",
    "kbbbbbbk",
    "kbbbbbbk",
    "kkkkkkkk",
  ],
  palette: { k, b: "#b06a3b", g: gold },
};

export const gem: Sprite = {
  rows: [
    "..kkkk..",
    ".kwmmmk.",
    "kwmmmmmk",
    "kmmmmmTk",
    ".kmmmTk.",
    "..kmTk..",
    "...kk...",
    "........",
  ],
  palette: { k, m: mint, T: mintDark, w: white },
};

export const bolt: Sprite = {
  rows: [
    "...kkkk.",
    "..kggk..",
    ".kggk...",
    "kggggggk",
    "kkkkgGk.",
    "...kGk..",
    "..kGk...",
    "..kk....",
  ],
  palette: { k, g: gold, G: goldDark },
};

export const envelope: Sprite = {
  rows: [
    "kkkkkkkk",
    "kkwwwwkk",
    "kwkwwkwk",
    "kwwkkwwk",
    "kwwwwwwk",
    "kwwwwwwk",
    "kkkkkkkk",
    "........",
  ],
  palette: { k, w: white },
};
