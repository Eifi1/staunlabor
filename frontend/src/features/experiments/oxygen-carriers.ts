/**
 * The four carriers of oxygen a reader can choose on /oxygen: p50, Hill's
 * coefficient and the shift by acid of each. Apart from the page and the
 * drawings since both read them. Their sources are the engine's
 * (`oxygen_binding.py`) and the checks' (`domain/checks/oxygen.py`): myoglobin's
 * 2.39 mmHg is Schenkman and others' of 1997, the foetus's 19 mmHg Wikipedia's.
 */

import { BOHR, type Blood } from "./simulate/oxygen";

type Carrier = Pick<Blood, "p50_mmhg" | "hill" | "bohr">;

export const MYOGLOBIN: Carrier = { p50_mmhg: 2.39, hill: 1, bohr: 0 };

export type CarrierName = "blood" | "lone" | "foetus" | "myoglobin";

export const CARRIERS: Readonly<Record<CarrierName, Carrier>> = {
  blood: { p50_mmhg: 26.6, hill: 2.7, bohr: BOHR },
  lone: { p50_mmhg: 26.6, hill: 1, bohr: 0 },
  foetus: { p50_mmhg: 19, hill: 2.7, bohr: BOHR },
  myoglobin: MYOGLOBIN,
};

export const CARRIER_NAMES = Object.keys(CARRIERS) as CarrierName[];

/** The name of the carrier `b` is, if it is one of the four. */
export const carrierOf = (b: Blood): CarrierName | null =>
  CARRIER_NAMES.find((name) => CARRIERS[name].p50_mmhg === b.p50_mmhg && CARRIERS[name].hill === b.hill) ?? null;
