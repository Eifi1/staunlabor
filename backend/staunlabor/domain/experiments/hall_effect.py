"""The current that steps aside (the page ``hall``): a strip that carries a current, a magnet
held to its face, and a voltage from edge to edge whose sign tells what is running inside.

Drawn from above: the current ``I`` runs to the right, the field ``B`` points away from the
reader when it is positive, and the voltage is the upper edge's against the lower one's.

**Two pushes in balance.** The field pushes every charge ``q`` across the strip with ``q·v·B``.
Positive charges that run with the current and negative ones that run against it are pushed to
the *same* edge, so that edge takes on the sign of whatever runs. It fills until its charge
pushes back as hard, ``q·E = q·v·B`` (OpenStax, "University Physics", volume 2, §11.6).

**The voltage** (:func:`voltage`). With ``I = n·q·v·w·d`` for a strip ``w`` wide and ``d``
thick, and ``U = E·w``, the width falls out: ``U = I·B/(n·q·d) = R·I·B/d``. ``R`` is the
Hall coefficient, negative for electrons, positive where the current behaves as if positive
charges ran.

**Four strips** (:data:`STRIPS`), all of them things a school laboratory buys. Copper and
zinc foils of 35 by 25 mm, 18 and 25 µm thick (PHYWE's carrier boards 11803 and 11804), with
the coefficients of a table in EPFL's laboratory notes; and crystals of germanium of 20 by 10
by 1 mm, one with electrons to spare and one short of them, with the coefficients PHYWE
measured on its own.

**From the voltage back to the charges** (:func:`figures`). ``n = 1/(|R|·e)`` and
``v = |U|/(B·w) = |R|·I/(w·d)``: how many run, and how fast.

**What it leaves out.** One kind of charge carries everything here. In zinc and in warm
germanium electrons and holes run at once, and what is measured is what is left of the two;
warm the p-germanium and its sign turns over. So for zinc, and strictly for copper too, ``n`` is
what one kind alone would have to be, not a count. The resistance that grows with the field; a
zero reading that is not naught because the two taps do not sit quite opposite each other;
voltages from warm joints, as large as the metals' own; the instant in which the edges fill.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

ELEMENTARY_C = 1.602176634e-19


@dataclass(frozen=True)
class Strip:
    #: R: what the material makes of current and field, m³/C; its sign is the charges' sign.
    hall_m3_c: float
    #: The strip itself, mm, and how thick it is as sold, µm.
    length_mm: float
    width_mm: float
    thickness_um: float
    #: The current it is used with, and the most it bears, A.
    usual_a: float
    most_a: float


STRIPS = {
    "copper": Strip(-0.540e-10, 35.0, 25.0, 18.0, 12.0, 20.0),
    "zinc": Strip(0.33e-10, 35.0, 25.0, 25.0, 12.0, 20.0),
    "n_germanium": Strip(-4.8e-3, 20.0, 10.0, 1000.0, 0.030, 0.030),
    "p_germanium": Strip(4.17e-3, 20.0, 10.0, 1000.0, 0.030, 0.030),
}


@dataclass(frozen=True)
class Setup:
    #: One of :data:`STRIPS`.
    strip: str = "copper"
    #: I, to the right.
    current_a: float = 12.0
    #: B, away from the reader when positive.
    field_mt: float = 250.0
    #: d: how thick the strip is.
    thickness_um: float = 18.0

    def __post_init__(self) -> None:
        if self.strip not in STRIPS:
            raise ValueError("the strip is copper, zinc, n_germanium or p_germanium")
        if not (math.isfinite(self.current_a) and 0.0001 <= self.current_a <= STRIPS[self.strip].most_a):
            raise ValueError("the current is 0.1 mA to the most this strip bears")
        if not (math.isfinite(self.field_mt) and -300 <= self.field_mt <= 300):
            raise ValueError("the field is -300 to 300 mT")
        if not (math.isfinite(self.thickness_um) and 5 <= self.thickness_um <= 1000):
            raise ValueError("the strip is 5 to 1000 micrometres thick")


def voltage(s: Setup, field_mt: float) -> float:
    """``U = R·I·B/d``: the upper edge against the lower one, V, in a field of ``field_mt``."""
    return STRIPS[s.strip].hall_m3_c * s.current_a * (field_mt / 1000) / (s.thickness_um * 1e-6)


@dataclass(frozen=True)
class HallFigures:
    #: The upper edge against the lower one.
    voltage_v: float
    #: What runs: −1 for electrons, 1 for holes.
    charge: int
    #: How fast it runs along the strip, and how long it takes from end to end.
    drift_m_s: float
    along_s: float
    #: How many run in a cubic metre, if one kind alone does it.
    carriers_m3: float


def figures(s: Setup) -> HallFigures:
    """The page's numbers for ``s``."""
    strip = STRIPS[s.strip]
    size = abs(strip.hall_m3_c)
    drift = size * s.current_a / (strip.width_mm * 1e-3 * s.thickness_um * 1e-6)
    return HallFigures(
        voltage_v=voltage(s, s.field_mt),
        charge=1 if strip.hall_m3_c > 0 else -1,
        drift_m_s=drift,
        along_s=strip.length_mm * 1e-3 / drift,
        carriers_m3=1 / (size * ELEMENTARY_C),
    )
