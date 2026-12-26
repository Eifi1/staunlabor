"""The electric fence, checked: the voltage left on the wire at 500 Ω, against a farmers' guide's table; the charge of a pulse
(derived) and its duration as the standard counts it (derived); the line's two ends, 1 mC at a microsecond and 10 C at 300 s, against
Panescu and others; and when the mains' charge reaches the line (derived).

The first case holds only how the voltage is shared: the inner resistance was chosen so that its value lies in the guide's range.

The task's one reference was Wikipedia's "Electric fence", which has no figure for a pulse but its rate; the German article
has them. The standard itself (IEC 60335-2-76) is sold, so its India edition was read, at the Internet Archive. That the
model's fences stay below the line, or do not, is no published result: the engine's tests hold it and no case here does.

There is no route: the page asks the port (``simulate/electricfence.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fence_pulse as engine

_TABLE = Source(
    cite="aid infodienst, “Sichere Weidezäune”, table 2 (Technische Daten von Elektrozaungeräten)",
    url="https://mleuv.brandenburg.de/sixcms/media.php/9/Sichere-Weidezaeune-BLE.pdf",
    quote="12-Volt Akkugeräte … Ladeenergie 1 Joule – 8 Joule … Zaunspannung Maximal 7.000 Volt – 15.000 Volt … "
    "an 500 Ohm 3.500 Volt – 5.000 Volt",
)
_CAPACITOR = Source(
    cite="Wikipedia (German), “Elektrozaun”",
    url="https://de.wikipedia.org/wiki/Elektrozaun",
    quote="Die Energie wird in einem Kondensator gespeichert, von einem elektronischen Schalter in kurze Pulse zerhackt "
    "und alle 1 bis 2 Sekunden abgegeben.",
)
_ENERGY = Source(
    cite="OpenStax, College Physics 2e, § 19.7, Example 19.11 (Capacitance in a Heart Defibrillator)",
    url="https://openstax.org/books/college-physics-2e/pages/19-7-energy-stored-in-capacitors",
    quote="C = 2E_cap/V²",
)
_STANDARD = Source(
    cite="IS 302-2-76:1999 (Electric fence energizers), clause 2.118",
    url="https://archive.org/details/gov.in.is.302.2.76.1999",
    quote="Duration of that part of the impulse which contains 95 percent of the overall energy and is the shortest interval "
    "of integration of I(t) that gives 95 percent of the integration of I(t) over the total impulse.",
)
_LINE = Source(
    cite="D. Panescu, M. Kroll, C. Andrews, H. Pratt, “Transthoracic ventricular fibrillation charge thresholds”, "
    "Annu. Int. Conf. IEEE Eng. Med. Biol. Soc. (2015), abstract",
    url="https://doi.org/10.1109/embc.2015.7320055",
    quote="The model predicted a transthoracic charge VFT of 1 mC at 1 μs duration. The charge VFT increased with stimulus "
    "duration and reached 10 C at 300 s.",
)
_PLATEAU = Source(
    cite=_LINE.cite,
    url=_LINE.url,
    quote="From 10 ms to 5 s, charge VFTs tracked through a transition zone that could be approximated as a constant charge "
    "model Q≈100 mC.",
)

_PAGE = engine.Fence()
_FULL = engine.Fence(voltage_kv=10.0, energy_j=5.0)


def _socket_meets_the_line() -> float:
    """When the mains' charge reaches the line, ms, found by halving."""
    low, high = 1.0, 1000.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.socket_mc(middle) < engine.line_mc(middle) else (low, middle)
    return low


def _setting(f: engine.Fence) -> dict[str, float | str]:
    return {"voltage_kv": f.voltage_kv, "energy_j": f.energy_j, "body_ohm": f.body_ohm}


CASES: tuple[Case, ...] = (
    Case(
        key="touched",
        unit="V",
        # The middle of the table's 3500 to 5000 V.
        expected=lambda: 4250.0,
        measured=lambda: 1000 * engine.figures(_PAGE).touched_kv,
        # The table's range, 750 V to either side.
        tolerance=0.1765,
        sources=(_TABLE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="charge",
        unit="mC",
        # Q = C·U = 2E/U = 2 · 5/10 000 V = 1 mC.
        expected=lambda: 1.0,
        # Fifty time constants on, when nothing flows any more.
        measured=lambda: engine.charge_mc(_FULL, 50 * engine.tau_ms(_FULL)),
        tolerance=1e-9,
        sources=(_CAPACITOR, _ENERGY),
        derived=True,
        setting=_setting(_FULL),
    ),
    Case(
        key="duration",
        unit="ms",
        # The quote integrates I(t) but speaks of the energy, which goes with I²; the energy is what is taken here.
        # What is left of the energy falls as e^(−2t/τ), so 5 % are left after τ·ln(20)/2; τ = 1000 Ω · 93.75 nF.
        expected=lambda: 0.09375 * math.log(20) / 2,
        measured=lambda: engine.figures(_PAGE).duration_ms,
        tolerance=1e-9,
        sources=(_STANDARD, _ENERGY),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="short",
        unit="mC",
        expected=lambda: 1.0,
        measured=lambda: engine.line_mc(0.001),
        # Weiss's slope adds half a thousandth in the microsecond.
        tolerance=1e-3,
        sources=(_LINE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="long",
        unit="C",
        expected=lambda: 10.0,
        measured=lambda: engine.line_mc(300_000.0) / 1000,
        # 38 mA for 300 s are 11.4 C: the source's own approximation of its 10 C.
        tolerance=0.15,
        sources=(_LINE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="socket",
        unit="ms",
        # 230 V/1000 Ω = 0.23 A; 100 mC/0.23 A = 435 ms.
        expected=lambda: 100 / 0.23,
        measured=_socket_meets_the_line,
        tolerance=1e-9,
        sources=(_PLATEAU,),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
