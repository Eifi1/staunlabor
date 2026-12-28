/**
 * The words of the visitor's own test on the page `wholewords`, in the page's language: 24 pairs apart in one letter, six
 * for each place, and the other three letters shuffled for the jumble. The Chinese page takes the English ones: the test
 * is about letters.
 *
 * Material of a test, not text: apart from the locales, since the pairs of one language are no translation of another's.
 * The English pairs are the engine's `PAIRS`, held to it by `wholewords-page.test.tsx`.
 */

import type { Trial } from "./simulate/wholewords";

/** Word, word, the shuffled rest; no accents, since capitals show them unevenly. */
const ENTRIES: Record<string, string> = {
  en:
    "HAND SAND DNA, COLD GOLD LDO, BOOK COOK KOO, NAIL TAIL LIA, MOON SOON NOO, COAT GOAT TAO, READ ROAD ADR, BALL BELL LBL, " +
    "LAND LEND NDL, BOAT BEAT ATB, FARM FIRM RMF, LAST LOST TSL, WINE WIRE EIW, TAKE TALE AET, SHIP SHOP HPS, ROPE ROSE OER, " +
    "POST PORT TPO, LAKE LATE AEL, WORK WORD RWO, FOOT FOOD OFO, RICE RICH IRC, PARK PART RPA, FISH FIST SFI, HEAR HEAT AEH",
  "de-CH":
    "HAND WAND DNA, HAUS MAUS SUA, HOSE ROSE SEO, BUCH TUCH HCU, NEST REST TSE, PILZ MILZ LZI, MOND MUND NDM, BALD BILD LDB, " +
    "LUST LIST STL, FEST FAST TSF, GOLD GELD LDG, RAND RIND DNR, NASE NAME EAN, RABE RATE AER, SALZ SATZ ZSA, WIND WILD DWI, " +
    "WELT WERT EWT, BETT BEET TBE, WEIN WEIT EWI, BEIN BEIL EBI, HALS HALT LHA, HERD HERZ RHE, ZAHL ZAHN HZA, FELD FELS LFE",
  fr:
    "MAIN PAIN NIA, JOUR FOUR RUO, DENT VENT TNE, ROSE POSE SEO, CODE MODE DEO, BOIS FOIS SIO, SALE SOLE ESL, RIDE RUDE EDR, " +
    "PORT PART TPR, SORT SERT TSR, LAME LIME ELM, RAVE RIVE EVR, LUNE LUGE UEL, JOUE JOIE OEJ, CAGE CAVE AEC, VITE VIDE EIV, " +
    "PIRE PIPE EIP, NOTE NOCE OEN, FILS FILM LFI, LOIN LOIS IOL, TROU TROP RTO, SANG SANS NSA, CHAT CHAR HCA, VERT VERS RVE",
  it:
    "MANO SANO NOA, CANE PANE NEA, VINO PINO NIO, ROSA COSA SAO, MARE FARE RAE, DITO SITO TIO, NAVE NEVE ENV, LANA LUNA NAL, " +
    "PALO POLO OPL, SALE SOLE ESL, RAMO REMO ORM, MOTO MUTO OMT, RIVA RIGA IAR, LAGO LATO OAL, CAPO CASO OAC, NOTE NOVE OEN, " +
    "FUMO FUSO OUF, SERA SETA AES, VELA VELO LVE, FILA FILO LFI, MELA MELO LME, BUCA BUCO CBU, CERA CERO RCE, FOCA FOCE CFO",
  es:
    "MANO SANO NOA, CAMA RAMA MAA, GATO PATO TAO, VINO PINO NIO, ROSA COSA SAO, LUNA CUNA NUA, PALO POLO OPL, MESA MISA ASM, " +
    "DEDO DADO ODD, PERA PARA ARP, LANA LONA ALN, RATA RUTA ATR, CASA CAJA AAC, LAGO LADO OAL, HOJA HORA OAH, BOLA BOTA OAB, " +
    "SETA SEDA AES, TORO TODO OOT, VELA VELO LVE, FILA FILO LFI, CERO CERA RCE, SACO SACA CSA, PASO PASA PSA, TIRO TIRA RTI",
  hu:
    "DOMB GOMB BMO, LIBA HIBA BIA, HOLT VOLT TLO, FENT LENT TNE, PART TART TRA, LESZ TESZ ZSE, HEGY HOGY YGH, VESZ VISZ ZVS, " +
    "MENT MINT NTM, TELT TILT TTL, PAPA PIPA APP, FAGY FOGY YGF, RUHA RUCA UAR, FOLT FONT OTF, KUPA KUKA UAK, TEVE TELE EET, " +
    "BABA BAKA AAB, ZENE ZEKE EEZ, SZEM SZED ZSE, TOLD TOLL LTO, KELL KELT LKE, MOST MOSD SMO, HALL HALK LHA, REND RENG NRE",
};

/** A trial made ready: what is shown, the place asked for, the two letters offered in the alphabet's order, and the right one. */
export interface Ready {
  shown: string;
  place: number;
  offered: readonly [string, string];
  right: string;
}

/** What `trial` shows in the language `locale`. */
export function made(trial: Trial, locale: string): Ready {
  const [one, other, rest] = (ENTRIES[locale] ?? ENTRIES.en).split(", ")[trial.pair].split(" ");
  const [word, wrong] = trial.first ? [one, other] : [other, one];
  const place = [...word].findIndex((letter, i) => letter !== wrong[i]);
  const right = word[place];
  const others = trial.kind === "jumble" ? rest : "###";
  const shown = trial.kind === "word" ? word : others.slice(0, place) + right + others.slice(place);
  const offered = [right, wrong[place]].sort() as [string, string];
  return { shown, place, offered, right };
}
