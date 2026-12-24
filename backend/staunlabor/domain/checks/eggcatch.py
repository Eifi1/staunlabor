"""The egg in the sheet, checked: the fall on to a hard support that just breaks an egg, against the simulated drops of the
paper the egg's numbers come from; the energy its shell bears, by the paper's formula; the shock of a stop, by Wikipedia's
rule of the fall over the stopping way; and three derived ones: the hands' time from the impulse, the sheet's force from the
paper's energy under a straight line, and the way the longest listed egg toss asks of two hands.

The paper's page at the publisher answered with an error on the day; its text was read from the same article's PDF (CC BY) in
Fermat's Library. No source fetched states the page's sum of two springs, so the page's forces differ from the one-spring
formulas by the egg's own flattening, and the tolerances say by how much. There is no time loop: the page asks the browser
port (``simulate/eggcatch.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import catching_egg as engine

_PAPER = "https://doi.org/10.1038/s42005-025-02087-0"
_CITE = (
    "A. Sutanto, S. Abu-Qbeitah and others, “Challenging common notions on how eggs break and the role of strength versus "
    "toughness”, Communications Physics 8, 182 (2025)"
)

_DROP = Source(
    cite=f"{_CITE}, §Dynamic drop tests corroborate static results",
    url=_PAPER,
    quote="Notably, fracture is first observed when eggs are dropped from a height of 8.6 mm for the vertical orientation. "
    "Orienting the egg along its equator allowed it to reach 0.3 mm higher than in the vertical orientation without "
    "cracking, confirming a real albeit small advantage of dropping the egg along its equator.",
)
_PEAK = Source(
    cite=f"{_CITE}, §Peak force is independent of orientation",
    url=_PAPER,
    quote="the peak forces are found to be similar: around 46.0 ± 6.61 N (“mean-value” ± “standard-deviation”) for the "
    "vertical and 45.2 ± 5.52 N for the horizontal.",
)
_ENERGY = Source(
    cite=f"{_CITE}, §Eggs are tougher when loaded on their equator",
    url=_PAPER,
    quote="We find that eggs loaded horizontally exhibit ~ 30% greater displacement upon cracking (0.213 ± 0.022 mm) "
    "compared to eggs loaded vertically (0.161 ± 0.015 mm). … the area under the force-displacement curves up to the point "
    "of fracture, i.e., E = FΔ/2, assuming linear dependence between compressive force and displacement.",
)
_MASS = Source(
    cite=f"{_CITE}, §Methods",
    url=_PAPER,
    quote="We calculated the average length to be 56 mm, the average width to be 44mm, and the average mass to be 59 g.",
)
_SHOCK = Source(
    cite="Wikipedia, “g-force”",
    url="https://en.wikipedia.org/wiki/G-force",
    quote="After a free fall from a height h followed by deceleration over a distance d during an impact, the shock on an "
    "object is (h/d) · g0.",
)
_IMPULSE = Source(
    cite="Wikipedia, “Impulse (physics)”",
    url="https://en.wikipedia.org/wiki/Impulse_(physics)",
    quote="so the impulse J delivered by a constant force F acting for time Δt is: J = F Δt … an impulse may also be "
    "regarded as the change in momentum of an object to which a resultant force is applied.",
)
_TOSS = Source(
    cite="Wikipedia, “Egg tossing”, §Records",
    url="https://en.wikipedia.org/wiki/Egg_tossing",
    quote="An egg throwing feat was recorded in the Guinness Book of World Records: on November 12, 1978, Johnny Dell Foley "
    "successfully tossed a fresh hen's egg for a distance of 323 ft 2in (98.51m) to a Keith Thomas at Jewett, Texas. Since "
    "2000 the feat is no longer listed in the book.",
)
_RANGE = Source(
    cite="Wikipedia, “Projectile motion”, §Maximum distance of projectile",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="d = (v₀²/|g|) sin(2θ) … Thus the maximum distance is obtained if θ is 45 degrees.",
)

#: The sources' numbers, written out again by hand.
_G = 9.80665
_KG = 0.059
_N = 45.2
_FLAT_M = 0.213e-3
#: The slowest throw that covers the listed toss, without air: 31.08 m/s.
_TOSS_MS = math.sqrt(_G * 98.51)


def _setting(**values: float | str) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "catcher": "sheet",
        "speed_ms": 10.0,
        "give_m": 0.4,
        "mass_g": 59.0,
        "break_n": 45.2,
    }
    return page | values


#: The shock's stop: a fall of 1 m, over in 10 cm.
_FALL_MS = math.sqrt(2 * _G * 1.0)

CASES: tuple[Case, ...] = (
    Case(
        key="drop",
        unit="mm",
        # 8.6 mm and 0.3 more.
        expected=lambda: 8.9,
        measured=lambda: engine.figures(engine.Setup("wall", 0.4)).hard_drop_m * 1000,
        # A simulated shell with a liquid inside against one spring: 8.3 mm, 6.5 % less.
        tolerance=0.1,
        sources=(_DROP,),
        setting=_setting(catcher="wall", speed_ms=0.4),
    ),
    Case(
        key="shell",
        unit="mJ",
        # 45.2 N · 0.213 mm/2 = 4.81 mJ.
        expected=lambda: _N * _FLAT_M / 2 * 1000,
        measured=lambda: engine.figures(engine.Setup()).egg_energy_j * 1000,
        tolerance=1e-9,
        sources=(_PEAK, _ENERGY),
        setting=_setting(),
    ),
    Case(
        key="shock",
        unit="g",
        # 1 m over 0.1 m: 10 g.
        expected=lambda: 1.0 / 0.1,
        measured=lambda: engine.figures(engine.Setup("hands", _FALL_MS, 0.1)).decel_g,
        # The egg's own flattening, a hundredth of a millimetre, adds a 7000th to the way.
        tolerance=5e-4,
        sources=(_SHOCK,),
        setting=_setting(catcher="hands", speed_ms=_FALL_MS, give_m=0.1),
    ),
    Case(
        key="impulse",
        unit="ms",
        # F = m·v²/(2s), so m·v/F = 2s/v = 80 ms.
        expected=lambda: 2 * 0.4 / 10 * 1000,
        measured=lambda: engine.figures(engine.Setup("hands")).stop_s * 1000,
        # The hands' force first has to build up as the egg flattens: some 10 µs more.
        tolerance=5e-4,
        sources=(_IMPULSE,),
        derived=True,
        setting=_setting(catcher="hands"),
    ),
    Case(
        key="sheet",
        unit="N",
        # ½·m·v² = F·s/2, so F = 0.059 · 100/0.4 = 14.75 N.
        expected=lambda: _KG * 10**2 / 0.4,
        measured=lambda: engine.figures(engine.Setup()).force_n,
        # The egg's own flattening, 0.07 mm, adds a 5800th to the way.
        tolerance=5e-4,
        sources=(_ENERGY, _MASS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="record",
        unit="cm",
        # ½·m·g·d = 28.5 J; less the shell's 4.8 mJ, over 45.2 N: 63.0 cm.
        expected=lambda: (_KG * _G * 98.51 / 2 - _N * _FLAT_M / 2) / _N * 100,
        measured=lambda: engine.figures(engine.Setup("hands", _TOSS_MS, 0.64)).least_hands_m * 100,
        tolerance=1e-9,
        sources=(_TOSS, _RANGE, _PEAK, _MASS),
        derived=True,
        setting=_setting(catcher="hands", speed_ms=_TOSS_MS, give_m=0.64),
    ),
)
