"""Why the kettle whistles: steam leaves through two small holes, one behind the other, and sings.

The exhibit is a whistling kettle's whistle cut open: two plates across the spout, a hole in the middle of each, a
flat chamber between them. The page asks how a steady stream becomes a tone. The first hole makes a jet of the steam, a jet
wobbles, the wobbles hit the rim of the second hole and leave it as rings of swirling steam, and each ring's push goes
back to the first hole and sets off the next wobble. R. H. Henrywood and A. Agarwal ("The aeroacoustics of a steam
kettle", Physics of Fluids 25, 107101, 2013) blew air through model whistles and found two kinds of behaviour, and this
module follows their abstract, the only part of the paper that is open:

* **Below a Reynolds number of about 2000** (hole and jet speed) the tone hardly changes with the flow: the whistle
  answers as a Helmholtz resonator, "a near-constant frequency behaviour".
* **Above it** "the whistle exhibits a constant Strouhal number behaviour": the tone rises with the steam's speed. A
  review (A. J. T. M. Mathijssen and others, "Culinary fluid mechanics", arXiv 2201.12128) puts the number at 0.2, on
  the hole's diameter, "and not the plate separation distance".

**The steam.** All of the heat that goes into the boiling water makes steam, ``P = ṁ·L_v``, and all of the steam leaves
through the hole, filling it: ``U = 4P/(π·δ²·ρ·L_v)``. Steam at 1 atm on the point of condensing, from the NIST Chemistry
WebBook. So the switch lies at ``P = Re·π·μ·δ·L_v/4``, which does not contain the steam's density.

**The chamber's tone.** ``f_H = c/(2π)·√(A/(V·L′))``, ``A`` the hole, ``V`` the chamber, and for a hole in a thin plate
``L′ = δ``, the hole's own width (Z. Zeng and A. Sharma, arXiv 2302.08037, appendix A, after Ma and others). For a round chamber
this is ``c/(2π·D)·√(δ/h)``. Henrywood and Agarwal's own model of this part could not be read.

**The spout.** Above the switch their model couples the rings with "the resonant modes of the upstream duct". The page
gives those of a pipe closed at the whistle and open to the kettle, ``f_n = n·c/(4L)`` for odd ``n`` (Wikipedia, "Acoustic
resonance"), and the one next to the tone. It does **not** compute how far the spout pulls the tone towards it. Which end
counts as open is this module's assumption, the one a tinkerer made for his own kettle too (J. Hrisko, "Acoustic
Signature of a Tea Kettle", Maker Portal, 2017). **His recording spoke against it**: the harmonics were "not exclusively
odd multiples", and the theory of the neck's standing waves "broke down". His estimate for the chamber was "somewhat
correct" for the beginning.

**Assumed**: the page's whistle (a hole of 3 mm, a chamber of 40 by 12 mm, a spout of 60 mm) and 300 W into the steam. The
sizes are chosen so that the two tones nearly meet at the switch; with others the tone jumps there.

**What it leaves out.** How loud it is, and from how little steam on it sounds at all. The air that leaves with the first
steam, drops, steam lost at the lid. That a jet narrows behind its hole. The jumps from one stage of the feedback to
the next and their hysteresis, the spout's pull, the harmonics. The second opening of the chamber. How fast the rings
travel: more slowly than the jet, so they follow each other more closely than the steam's way in a beat. Hrisko's kettle, with a
hole of a quarter of an inch, was recorded at 1500 to 3000 Hz: this module's ``0.2·U/δ`` would ask for 2 to 4 kW of steam
there, more than a hob gives, so in his kettle spout or chamber must set the tone, or the law is off.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Strouhal number on the hole and the jet's speed, and the Reynolds number from which on it holds.
STROUHAL = 0.2
SWITCH_RE = 2000.0
#: Steam at 1 atm and 99.974 °C (NIST Chemistry WebBook, SRD 69): density, speed of sound, viscosity.
STEAM_KG_M3 = 0.59766
STEAM_M_S = 472.18
STEAM_PA_S = 12.231e-6
#: What a kilogram of water takes to become steam there, J: the two enthalpies' difference, 2675.5 − 419.06 kJ/kg.
BOIL_J_KG = 2_256_440.0

#: What the page's sliders span: the heat into the steam, the holes, the chamber's width and depth, the spout.
POWERS_W = (50.0, 900.0)
HOLES_MM = (2.5, 7.0)
WIDTHS_MM = (20.0, 50.0)
GAPS_MM = (4.0, 20.0)
SPOUTS_MM = (20.0, 200.0)


@dataclass(frozen=True)
class Whistle:
    power_w: float = 300.0
    hole_mm: float = 3.0
    width_mm: float = 40.0
    gap_mm: float = 12.0
    spout_mm: float = 60.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the heat into the steam, W,", self.power_w, POWERS_W),
            ("the hole, mm,", self.hole_mm, HOLES_MM),
            ("the chamber's width, mm,", self.width_mm, WIDTHS_MM),
            ("the plates' distance, mm,", self.gap_mm, GAPS_MM),
            ("the spout, mm,", self.spout_mm, SPOUTS_MM),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class WhistleFigures:
    #: The steam a second, and how fast it goes through the hole.
    steam_g_s: float
    speed_ms: float
    reynolds: float
    #: The heat from which on the rings set the tone, and whether they do.
    switch_w: float
    rings: bool
    #: The chamber's tone, and what is heard: the chamber's below the switch, the rings' above.
    chamber_hz: float
    hz: float
    #: How far the steam goes in one beat of the tone.
    path_mm: float
    #: The spout's own tone next to it: its odd number, its pitch, and how far the tone lies above it (a share).
    spout_n: int
    spout_hz: float
    off: float
    #: The heat at which the rings beat just there; none if the slider or the switch does not allow it.
    spout_w: float | None


def _spout_w(hz: float, whistle: Whistle, switch_w: float) -> float | None:
    """The rings' law solved for the heat."""
    hole = whistle.hole_mm / 1000
    power = hz * hole / STROUHAL * math.pi * hole**2 / 4 * STEAM_KG_M3 * BOIL_J_KG
    return power if max(switch_w, POWERS_W[0]) <= power <= POWERS_W[1] else None


def figures(whistle: Whistle) -> WhistleFigures:
    """Everything the page shows of one whistle at one heat."""
    hole = whistle.hole_mm / 1000
    steam = whistle.power_w / BOIL_J_KG
    speed = 4 * steam / (math.pi * hole**2 * STEAM_KG_M3)
    switch = SWITCH_RE * math.pi * STEAM_PA_S * hole * BOIL_J_KG / 4
    rings = whistle.power_w >= switch
    chamber = STEAM_M_S / (2 * math.pi * whistle.width_mm / 1000) * math.sqrt(whistle.hole_mm / whistle.gap_mm)
    hz = STROUHAL * speed / hole if rings else chamber
    lowest = STEAM_M_S / (4 * whistle.spout_mm / 1000)
    number = 2 * max(0, math.floor((hz / lowest - 1) / 2 + 0.5)) + 1
    spout = number * lowest
    off = hz / spout - 1
    return WhistleFigures(
        steam_g_s=steam * 1000,
        speed_ms=speed,
        reynolds=STEAM_KG_M3 * speed * hole / STEAM_PA_S,
        switch_w=switch,
        rings=rings,
        chamber_hz=chamber,
        hz=hz,
        path_mm=speed / hz * 1000,
        spout_n=number,
        spout_hz=spout,
        # On the spout's tone the share is naught, not the last digit of a division.
        off=0.0 if abs(off) < 1e-9 else off,
        spout_w=_spout_w(spout, whistle, switch),
    )
