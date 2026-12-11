/**
 * Mozart's dice game, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mozart_dice.py` — the table of
 * numbers, the score of 176 bars and its reading, the pairs of faces of each
 * sum, the different bars of each column, the count of waltzes, the
 * likeliest waltz, the chance of the same one twice, the seeded throws
 * (Mulberry32), a tally of many waltzes and the notes as played — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the page throws a waltz, ten or a thousand at a press and plays
 * the notes at once. The generator works on 32-bit integers (`Math.imul`,
 * `>>>`), so a seed gives the same throws here as in the engine, throw for
 * throw. There is no route; a change is made in Python first. Not ported:
 * the first waltz's seed and how long a bar is played, which come with the
 * defaults the page fetches.
 */

/** The table of numbers: a row for each sum, 2 to 12, a column for each bar
 *  of the waltz, the first part's A to H, then the second part's. */
export const TABLE: readonly (readonly number[])[] = [
  [96, 22, 141, 41, 105, 122, 11, 30, 70, 121, 26, 9, 112, 49, 109, 14],
  [32, 6, 128, 63, 146, 46, 134, 81, 117, 39, 126, 56, 174, 18, 116, 83],
  [69, 95, 158, 13, 153, 55, 110, 24, 66, 139, 15, 132, 73, 58, 145, 79],
  [40, 17, 113, 85, 161, 2, 159, 100, 90, 176, 7, 34, 67, 160, 52, 170],
  [148, 74, 163, 45, 80, 97, 36, 107, 25, 143, 64, 125, 76, 136, 1, 93],
  [104, 157, 27, 167, 154, 68, 118, 91, 138, 71, 150, 29, 101, 162, 23, 151],
  [152, 60, 171, 53, 99, 133, 21, 127, 16, 155, 57, 175, 43, 168, 89, 172],
  [119, 84, 114, 50, 140, 86, 169, 94, 120, 88, 48, 166, 51, 115, 72, 111],
  [98, 142, 42, 156, 75, 129, 62, 123, 65, 77, 19, 82, 137, 38, 149, 8],
  [3, 87, 165, 61, 135, 47, 147, 33, 102, 4, 31, 164, 144, 59, 173, 78],
  [54, 130, 10, 103, 28, 37, 106, 5, 35, 20, 108, 92, 12, 124, 44, 131],
];

/** The table of music: each bar's treble, then after `|` its bass; a note is
 *  its name and octave, notes struck together joined by `+`, then `:` and
 *  its length in sixteenths; `r` is a rest. */
export const SCORE: Readonly<Record<number, string>> = {
  1: "f5:2 d5:2 g5:2 | f3:2 d3:2 g3:2",
  2: "a4:2 f#4:1 g4:1 b4:1 g5:1 | b2+g3:4 r:2",
  3: "g5:2 c5:2 e5:2 | c3+e3:4 r:2",
  4: "g5:2 d5:4 | g2:1 b2:1 g3:2 b2:2",
  5: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  6: "g4:2 c5:2 e5:2 | c3+e3:4 r:2",
  7: "e5:1 c5:1 e5:1 g5:1 c6:1 g5:1 | c3+g3:4 r:2",
  8: "c5:4 r:2 | c3:2 g2:2 c2:2",
  9: "c5+e5:2 b4+d5:2 r:2 | g3:4 g2:2",
  10: "b4:1 a4:1 b4:1 c5:1 d5:1 b4:1 | g3:4 r:2",
  11: "e5:1 c5:1 b4:1 a4:1 g4:1 f#4:1 | c3:2 d3:2 d2:2",
  12: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
  13: "c5:2 g4:2 e4:2 | e3+g3:4 r:2",
  14: "c5:4 r:2 | c3:2 g2:2 c2:2",
  15: "e5:2 g5:1 e5:1 c5:2 | c3+g3:4 c3+e3:2",
  16: "a5:2 f#5:2 d5:2 | d3+f#3:4 c3+f#3:2",
  17: "c5:1 g4:1 c5:1 e5:1 g4:1 c5:1 | e3+g3:4 r:2",
  18: "g4:2 c5:2 e5:2 | c3+e3:4 c3+g3:2",
  19: "e5:1 c5:1 e5:2 g5:2 | c3+g3:4 c3+e3:2",
  20: "g5:2 b5:1 d6:1 d5:2 | b2:4 r:2",
  21: "c5:1 e5:1 g5:1 d5:1 a4:1 f#5:1 | c3:2 d3:2 d2:2",
  22: "e5:2 c5:2 g4:2 | c3:4 r:2",
  23: "f5:1 e5:1 d5:1 e5:1 f5:1 g5:1 | f3:1 e3:1 d3:1 e3:1 f3:1 g3:1",
  24: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  25: "d4:1 f#4:1 a4:1 d5:1 f#5:1 a5:1 | d3:4 c3:2",
  26: "c5+e5:2 c5+e5:2 c5+e5:2 | c3:1 e3:1 g3:1 e3:1 c4:1 c3:1",
  27: "f5:1 e5:1 f5:1 d5:1 c5:1 b4:1 | g3+b3:4 r:2",
  28: "f#5:1 d5:1 a4:1 a5:1 f#5:1 d5:1 | c3+a3:4 r:2",
  29: "b4:1 d5:1 g5:1 d5:1 b4:2 | g3:4 g2:2",
  30: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  31: "e5:1 c5:1 g4:2 e5:2 | c3+g3:4 c3+g3:2",
  32: "g4:2 c5:2 e5:2 | c3+e3:4 r:2",
  33: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  34: "e5:1 c5:1 d5:1 b4:1 g4:2 | g3:4 r:2",
  35: "a4:2 d5:2 f#5:2 | d3+f#3:4 c3+a3:2",
  36: "a4:1 e5:1 d5:1 g5:1 f#5:1 a5:1 | c3:2 d3:2 d2:2",
  37: "g5:1 b5:1 g5:1 d5:1 b4:2 | b2+d3:4 r:2",
  38: "c5:2 g4:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  39: "g5:2 g4:2 g4:2 | b2:1 d3:1 g3:1 d3:1 b2:1 g2:1",
  40: "c5:1 b4:1 c5:1 e5:1 g4:1 c5:1 | c3+e3:4 r:2",
  41: "c5:1 b4:1 c5:1 e5:1 g4:2 | c3+e3:4 r:2",
  42: "b4:1 c5:1 d5:1 b4:1 a4:1 g4:1 | g2:4 r:2",
  43: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 r:2",
  44: "a4:2 f5:1 d5:1 a4:1 b4:1 | f3:4 g3:2",
  45: "c5:1 b4:1 c5:1 g4:1 e4:1 c4:1 | e3+g3:4 r:2",
  46: "g5:2 b5:1 g5:1 d5:1 b4:1 | b2+d3:4 r:2",
  47: "g5:2 g5:1 d5:1 b5:2 | b2+d3:4 r:2",
  48: "e5:2 c5:1 e5:1 g5:1 c6:1 | c3+g3:4 c3+e3:2",
  49: "e5:2 c5:2 g4:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  50: "c5:2 e5:1 c5:1 g4:2 | e3+g3:4 r:2",
  51: "c5:1 g4:1 e5:1 c5:1 g5:1 e5:1 | c3+e3:4 r:2",
  52: "d5:1 c#5:1 d5:1 f5:1 g4:1 b4:1 | f3:4 g3:2",
  53: "c5+e5:2 c5+e5:1 d5+f5:1 e5+g5:2 | c3:4 r:2",
  54: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
  55: "g5:2 b5:2 d5:2 | b2+d3:4 r:2",
  56: "d5:1 b4:1 g4:2 r:2 | g2+g3:4 g3:2",
  57: "e5:2 c5:2 g4:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  58: "g5:2 e5:2 c5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  59: "g5:2 c5:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  60: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 r:2",
  61: "c5:2 e5:1 c5:1 g5:2 | e3+g3:4 r:2",
  62: "e5:1 c5:1 b4:1 g4:1 a4:1 f#4:1 | c3:2 d3:2 d2:2",
  63: "e5:1 c5:1 b4:1 c5:1 g4:2 | c3:4 r:2",
  64: "e5:1 g5:1 c6:1 g5:1 e5:1 c5:1 | c3+g3:4 c3+g3:2",
  65: "d5:1 a4:1 d5:2 f#5:2 | d3+f#3:4 r:2",
  66: "f#5:2 a5:2 f#5:2 | d3+a3:2 d3+f#3:2 c3+d3:2",
  67: "c5:1 b4:1 c5:1 e5:1 g4:1 c5:1 | c3+e3:4 e3+g3:2",
  68: "g5:2 b5:1 g5:1 d5:1 g5:1 | b2:4 r:2",
  69: "g5:2 e5:2 c5:2 | c3+e3:4 r:2",
  70: "f#5:2 a5:1 f#5:1 d5:1 f#5:1 | d3:4 c3:2",
  71: "g5:1 b5:1 d6:1 b5:1 g5:2 | b2+d3:4 b2+d3:2",
  72: "f5:1 e5:1 d5:1 c5:1 b4:1 d5:1 | f3:4 g3:2",
  73: "g5:2 e5:2 c5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  74: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 r:2",
  75: "d5+f#5:2 d5+f#5:2 d5+f#5:2 | c3:2 c3:2 c3:2",
  76: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 c3+g3:2",
  77: "g5:1 b5:1 g5:2 d5:2 | b2+d3:4 b2+g3:2",
  78: "c5:2 c4:2 r:2 | c3:4 c2:2",
  79: "c5:4 r:2 | c3:2 g2:2 c2:2",
  80: "d5:2 a4:2 f#5:2 | c3:4 r:2",
  81: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  82: "d5:1 b4:1 g4:2 g5:2 | b2+g3:4 b2+d3:2",
  83: "c5:4 r:2 | c3:2 g2:2 c2:2",
  84: "c5:1 g4:1 e5:1 c5:1 g5:1 e5:1 | c3+e3:4 r:2",
  85: "c5:2 e5:2 g4:2 | e3+g3:4 r:2",
  86: "d5:2 d5:1 g5:1 b5:2 | b2+g3:4 r:2",
  87: "g5:2 c5:2 e5:2 | c3+e3:4 c3+g3:2",
  88: "g5:1 d5:1 g5:1 b5:1 g5:1 d5:1 | b2+d3:4 b2+d3:2",
  89: "f5:1 e5:1 d5:2 g5:2 | f3:1 e3:1 d3:2 g3:2",
  90: "f#5:1 a5:1 d6:1 a5:1 f#5:1 a5:1 | c3+a3:4 c3+a3:2",
  91: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  92: "b4+d5:2 g5:1 b5:1 d5:2 | g2+g3:4 g3:2",
  93: "c5:4 r:2 | c3:2 g2:2 c2:2",
  94: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  95: "g5:2 e5:2 c5:2 | c3+e3:4 r:2",
  96: "e5:2 c5:2 g4:2 | c3:4 r:2",
  97: "g5:1 f#5:1 g5:1 d5:1 b4:1 g4:1 | b2+d3:4 b2+g3:2",
  98: "c5:2 g4:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  99: "f#5:2 a5:2 d5:2 | c3+a3:4 c3+a3:2",
  100: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  101: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3+g3:4 c3+e3:2",
  102: "f#5:1 d5:1 a4:2 f#5:2 | c3+a3:4 c3+a3:2",
  103: "c5:1 e5:1 c5:1 g4:1 e4:2 | e3+g3:4 r:2",
  104: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3:4 r:2",
  105: "f#5:2 a5:1 f#5:1 d5:1 f#5:1 | c3:4 r:2",
  106: "a4:2 d5:1 c5:1 b4:1 a4:1 | c3:2 d3:2 d2:2",
  107: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  108: "e5:2 g5:2 c6:2 | c3+g3:4 c3+e3:2",
  109: "d5:1 f5:1 d5:1 f5:1 b4:1 d5:1 | f3+a3:4 g3+d4:2",
  110: "b4+d5:1 a4+c5:1 a4+c5:1 g4+b4:1 g4+b4:1 f#4+a4:1 | c3:2 d3:2 d2:2",
  111: "c5:4 r:2 | c3:2 g2:2 c2:2",
  112: "e5:2 c5:2 g4:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  113: "f5:2 d5:2 b4:2 | g3+b3:4 r:2",
  114: "b4+d5:2 b4+d5:2 b4+d5:2 | g3:2 g3:2 g3:2",
  115: "c5:1 g4:1 e5:1 c5:1 g5:1 e5:1 | c3+e3:4 r:2",
  116: "d5:1 f5:1 a5:1 f5:1 d5:1 b4:1 | f3:4 g3:2",
  117: "d5:1 a4:1 d5:1 f#5:1 a5:1 f#5:1 | d3+f#3:4 r:2",
  118: "e5:1 a5:1 g5:1 b5:1 f#5:1 a5:1 | c3:2 d3:2 d2:2",
  119: "e5:1 c5:1 g5:1 e5:1 c6:1 g5:1 | c3+e3:4 r:2",
  120: "d6:2 a5:1 f#5:1 d5:1 a4:1 | d3+f#3:4 c3+f#3:2",
  121: "g5:2 b5:1 g5:1 d5:2 | b2+g3:4 r:2",
  122: "g5:1 f#5:1 g5:1 b5:1 d5:2 | b2+d3:2 b2+d3:2 b2+g3:2",
  123: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  124: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
  125: "g5:1 e5:1 d5:1 b4:1 g4:2 | g3:2 g2:2 r:2",
  126: "c5:1 g4:1 c5:1 e5:1 g5:1 c5+e5:1 | e3:4 e3:1 c3:1",
  127: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
  128: "b4:2 d5:2 g5:2 | g2:4 r:2",
  129: "a5:1 g5:1 f#5:1 g5:1 d5:2 | b2+d3:2 b2+d3:2 b2+g3:2",
  130: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
  131: "c5:4 r:2 | c3:2 g2:2 c2:2",
  132: "c5+e5:2 b4+d5:1 g4+b4:1 g4:2 | g3:2 g2:2 r:2",
  133: "d5:2 g5:1 d5:1 b4:1 d5:1 | b2+g3:4 r:2",
  134: "a4:1 e5:1 b4+d5:1 a4+c5:1 g4+b4:1 f#4+a4:1 | c3:2 d3:2 d2:2",
  135: "f#5:2 f#5:1 d5:1 a5:2 | c3+d3:2 c3+d3:2 c3+d3:2",
  136: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 r:2",
  137: "c5:2 g4:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  138: "a4+d5+f#5:2 f#5:4 | d2:1 d3:1 c#3:1 d3:1 c3:1 d3:1",
  139: "g5:1 b5:1 g5:1 b5:1 d5:2 | b2:4 r:2",
  140: "a4:2 a4:1 d5:1 f#5:2 | c3+f#3:2 c3+f#3:2 c3+a3:2",
  141: "d5:1 e5:1 f5:1 d5:1 c5:1 b4:1 | b2+g3:4 g2:2",
  142: "c5:2 g4:2 e5:2 | c3+e3:4 r:2",
  143: "g5:2 d5:1 b4:1 g4:2 | b2+d3:4 b2+d3:2",
  144: "g5:2 c5:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  145: "d5:1 f5:1 a4:1 d5:1 b4:1 d5:1 | f3:4 g3:2",
  146: "f#4+d5:2 d5+f#5:2 f#5+a5:2 | c3:2 c3:2 c3:2",
  147: "e5:1 c6:1 b5:1 g5:1 a5:1 f#5:1 | c3:2 d3:2 d2:2",
  148: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 r:2",
  149: "f5:1 d5:1 a4:2 b4:2 | f3:4 g3:2",
  150: "g4+c5+e5:2 e5:4 | c3:1 b2:1 c3:1 d3:1 e3:1 f#3:1",
  151: "c5:4 r:2 | c3:2 g2:2 c2:2",
  152: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 r:2",
  153: "d5:1 a4:1 f#5:1 d5:1 a5:1 f#5:1 | c3:4 r:2",
  154: "d5:1 c#5:1 d5:1 f#5:1 a5:1 f#5:1 | c3:4 r:2",
  155: "g5:1 b5:1 g5:1 d5:1 b4:1 g4:1 | b2+d3:4 r:2",
  156: "c5:1 g4:1 e5:1 c5:1 g5:2 | e3+g3:4 r:2",
  157: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3:4 r:2",
  158: "b4:2 d5:1 b4:1 a4:1 g4:1 | g2:4 r:2",
  159: "e5:1 g5:1 d5:1 c5:1 b4:1 a4:1 | c3:2 d3:2 d2:2",
  160: "c5:1 b4:1 c5:1 e5:1 g4:1 c5:1 | c3+e3:4 c3+e3:2",
  161: "f#4+d5:2 f#4+d5:2 f#4+d5:2 | c3:2 c3:2 c3:2",
  162: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3+g3:4 c3+e3:2",
  163: "g5:1 f#5:1 g5:1 d5:1 b4:1 g4:1 | b2+d3:4 r:2",
  164: "d5:2 g4:4 | g3:1 f#3:1 g3:1 d3:1 b2:1 g2:1",
  165: "d5:2 b4:2 g4:2 | b2:4 r:2",
  166: "d5:1 b5:1 g5:1 d5:1 b4:2 | g3+b3:4 r:2",
  167: "c5:2 c5:1 d5:1 e5:2 | c3+e3:4 r:2",
  168: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 e3+g3:2",
  169: "e5:1 g5:1 d5:1 g5:1 a4:1 f#5:1 | c3:2 d3:2 d2:2",
  170: "c5:4 r:2 | c3:2 g2:2 c2:2",
  171: "b4:1 c5:1 d5:1 e5:1 f5:1 d5:1 | g2+g3:4 b2+g3:2",
  172: "c5:4 r:2 | c3:2 g2:2 c2:2",
  173: "f5:1 a5:1 a4:2 b4:1 d5:1 | f3:4 g3:2",
  174: "g4:2 c5:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
  175: "e5:1 c5:1 b4:1 d5:1 g5:2 | g3:2 g2:2 r:2",
  176: "a5:1 g5:1 b5:1 g5:1 d5:1 g5:1 | b2+d3:4 b2+d3:2",
};

/** The second ending of column H of the first part: the same chord, its bass
 *  leading on to the second part. */
export const SECOND_ENDING = "g4+b4+d5+g5:4 r:2 | g2:2 b3:1 g3:1 f#3:1 e3:1";

export const SIDES = 6;
export const COLUMNS = 16;
export const PART = 8;
export const LOWEST = 2;
export const HIGHEST = 12;
/** Sixteenths to the bar: 3/8. */
export const SIXTEENTHS = 6;
/** The A above middle C, Hz, and its key. */
export const A4_HZ = 440;
export const A4_KEY = 69;
/** The most waltzes one visit's tally throws. */
export const MOST_WALTZES = 1000;

const STEPS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const NOTE = /^([a-g])(#?)(\d)$/;

/** The engine's `Note`: onset and length in sixteenths, key (60 middle C). */
export interface Note {
  onset: number;
  length: number;
  key: number;
}

export interface Bar {
  treble: Note[];
  bass: Note[];
}

/** The engine's `Group`: bars of one column that are the same music. */
export interface Group {
  bar: number;
  sums: number[];
  ways: number;
}

export interface Likeliest {
  bars: number[];
  chance: number;
}

export interface Throw {
  first: number;
  second: number;
}

/** The engine's `Sounding`: a note as played, in sixteenths from the waltz's start. */
export interface Sounding {
  start: number;
  length: number;
  key: number;
  bass: boolean;
}

function voice(text: string): Note[] {
  const notes: Note[] = [];
  let at = 0;
  for (const token of text.split(/\s+/).filter(Boolean)) {
    const [names, length] = token.split(":");
    if (!/^\d+$/.test(length ?? "") || Number(length) < 1) {
      throw new Error(`a note's length is a whole number of sixteenths: ${token}`);
    }
    if (names !== "r") {
      for (const name of names.split("+")) {
        const found = NOTE.exec(name);
        if (!found) throw new Error(`a note is a name and an octave: ${name}`);
        const step = STEPS[found[1]] + (found[2] ? 1 : 0);
        notes.push({ onset: at, length: Number(length), key: 12 * (Number(found[3]) + 1) + step });
      }
    }
    at += Number(length);
  }
  if (at !== SIXTEENTHS) throw new Error(`a voice fills its bar's ${SIXTEENTHS} sixteenths: ${text}`);
  return notes;
}

/** A bar of the score from its text: treble, `|`, bass. */
export function parse(text: string): Bar {
  const cut = text.indexOf("|");
  if (cut < 0) throw new Error(`a bar is its treble and its bass, apart by '|': ${text}`);
  return { treble: voice(text.slice(0, cut)), bass: voice(text.slice(cut + 1)) };
}

/** The 176 bars, parsed once. */
export const BARS: Readonly<Record<number, Bar>> = Object.fromEntries(
  Object.entries(SCORE).map(([number, text]) => [Number(number), parse(text)]),
);
const SECOND = parse(SECOND_ENDING);

/** A bar's notes as one string: the same music, the same string. */
const sameness = (bar: Bar) => JSON.stringify(bar);

function checkSum(total: number): number {
  if (!(total >= LOWEST && total <= HIGHEST)) throw new Error(`two dice show ${LOWEST} to ${HIGHEST}`);
  return total;
}

function checkColumn(column: number): number {
  if (!(column >= 0 && column < COLUMNS)) throw new Error(`the table's columns are 0 to ${COLUMNS - 1}`);
  return column;
}

/** The pairs of faces of two dice that add up to `total`: min(S − 1, 13 − S). */
export function ways(total: number): number {
  checkSum(total);
  return Math.min(total - 1, 13 - total);
}

/** The chance two dice show `total`. */
export function chance(total: number): number {
  return ways(total) / SIDES ** 2;
}

/** The bar the table names in `column` (0 to 15) for the sum `total`. */
export function barAt(column: number, total: number): number {
  return TABLE[checkSum(total) - LOWEST][checkColumn(column)];
}

/** The different bars of `column`, in the order of their first sum, each named
 *  by the bar of its likeliest sum. */
export function groups(column: number): Group[] {
  checkColumn(column);
  const found = new Map<string, number[]>();
  for (let total = LOWEST; total <= HIGHEST; total++) {
    const key = sameness(BARS[barAt(column, total)]);
    const sums = found.get(key);
    if (sums) sums.push(total);
    else found.set(key, [total]);
  }
  return [...found.values()].map((sums) => {
    let best = sums[0];
    for (const s of sums) if (ways(s) > ways(best)) best = s;
    return { bar: barAt(column, best), sums, ways: sums.reduce((n, s) => n + ways(s), 0) };
  });
}

/** How many different bars `column` offers. */
export function different(column: number): number {
  return groups(column).length;
}

/** The different waltzes the table makes. */
export function waltzes(): number {
  let count = 1;
  for (let column = 0; column < COLUMNS; column++) count *= different(column);
  return count;
}

/** The waltzes the table seems to make: 11¹⁶ (beyond 2⁵³, so not exact here). */
export function naive(): number {
  return (HIGHEST - LOWEST + 1) ** COLUMNS;
}

/** The waltz that comes most often, and its chance. */
export function likeliest(): Likeliest {
  const bars: number[] = [];
  let chanceOf = 1;
  for (let column = 0; column < COLUMNS; column++) {
    let best: Group | null = null;
    for (const g of groups(column)) if (best === null || g.ways > best.ways) best = g;
    bars.push(best!.bar);
    chanceOf *= best!.ways / SIDES ** 2;
  }
  return { bars, chance: chanceOf };
}

/** The chance two sets of sixteen throws give the same waltz. */
export function sameChance(): number {
  let out = 1;
  for (let column = 0; column < COLUMNS; column++) {
    let sum = 0;
    for (const g of groups(column)) sum += (g.ways / SIDES ** 2) ** 2;
    out *= sum;
  }
  return out;
}

/** The chance sixteen throws give the waltz `totals` pick: in each column the
 *  pairs of faces of every sum picking the same bar, over 36, multiplied. */
export function waltzChance(totals: readonly number[]): number {
  if (totals.length !== COLUMNS) throw new Error(`a waltz is ${COLUMNS} throws`);
  let out = 1;
  totals.forEach((total, column) => {
    checkSum(total);
    const group = groups(column).find((g) => g.sums.includes(total));
    out *= group!.ways / SIDES ** 2;
  });
  return out;
}

/** The bars `totals` pick, column by column from the first. */
export function waltz(totals: readonly number[]): number[] {
  if (totals.length > COLUMNS) throw new Error(`a waltz is at most ${COLUMNS} throws`);
  return totals.map((total, column) => barAt(column, total));
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` throws from `seed`: throw i takes draw 2i for the first die, 2i + 1 for the second. */
export function throws(seed: number, count: number = COLUMNS): Throw[] {
  const next = draws(seed);
  const out: Throw[] = [];
  for (let i = 0; i < count; i++) {
    const first = Math.floor(next() * SIDES) + 1;
    const second = Math.floor(next() * SIDES) + 1;
    out.push({ first, second });
  }
  return out;
}

/** How often each sum, 2 to 12, came in `waltzesThrown` waltzes, waltz k from the seed `seed + k`. */
export function tally(seed: number, waltzesThrown: number): number[] {
  const counts = new Array<number>(HIGHEST - LOWEST + 1).fill(0);
  for (let k = 0; k < waltzesThrown; k++) {
    for (const t of throws((seed + k) >>> 0)) counts[t.first + t.second - LOWEST] += 1;
  }
  return counts;
}

/** The bars in the order they sound, the bar each is played as: the first
 *  part twice, the second time ending on the second ending, then the second. */
function played(bars: readonly number[]): [number, Bar][] {
  if (bars.length !== COLUMNS) throw new Error(`a waltz to play is ${COLUMNS} bars`);
  bars.forEach((number, column) => {
    if (!TABLE.some((row) => row[column] === number)) throw new Error(`bar ${number} is not in column ${column}`);
  });
  const first: [number, Bar][] = bars.slice(0, PART).map((n) => [n, BARS[n]]);
  const last = bars[PART - 1];
  const ending: [number, Bar] = [last, { treble: BARS[last].treble, bass: SECOND.bass }];
  return [...first, ...first.slice(0, -1), ending, ...bars.slice(PART).map((n): [number, Bar] => [n, BARS[n]])];
}

/** Every note of the waltz as played, its start in sixteenths from the first. */
export function notes(bars: readonly number[]): Sounding[] {
  const out: Sounding[] = [];
  played(bars).forEach(([, bar], k) => {
    const at = k * SIXTEENTHS;
    for (const n of bar.treble) out.push({ start: at + n.onset, length: n.length, key: n.key, bass: false });
    for (const n of bar.bass) out.push({ start: at + n.onset, length: n.length, key: n.key, bass: true });
  });
  return out;
}

/** A key's pitch in equal temperament: 440 Hz · 2^((k − 69)/12). */
export function hz(key: number): number {
  return A4_HZ * 2 ** ((key - A4_KEY) / 12);
}
