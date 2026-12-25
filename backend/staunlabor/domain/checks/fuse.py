"""The wire that gives itself up, checked: the current a bare copper wire just bears, against Preece's constant of 1888; the
time a short circuit takes to bring it to its melting point, against Onderdonk's equation as Brooks writes it; the
cable's copper after a second at the data sheet's 150 A/mm², against its 160 °C; a wire of twice the thickness, against
German Wikipedia's melting integral that hangs on the cross-section alone; the current that holds the cable at 160 °C
(derived from the data sheet's table); and the melting time at twice the wire's current, against the heat balance summed
in small steps (derived).

The task named Wikipedia's "Fuse (electrical)" and an article "I2t". The second does not exist; German Wikipedia's
"Grenzlastintegral" has the integral. Preece's papers stand behind the Royal Society's gate and Onderdonk left none that
anyone has found: both are read in D. G. Brooks' two articles. The adiabatic equation of the wiring rules and its 115
were read at Bayerische Kabelwerke, who print HD 603 S1's table.

The page draws the browser port (``simulate/fuse.ts``), held to this engine by ``simulate/cases``. The expected values
are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import blowing_fuse as engine

_PREECE = Source(
    cite="D. G. Brooks and J. Adam, “Who Were Preece and Onderdonk?”, Printed Circuit Design & Fab, 29 June 2015",
    url="https://pcdandf.com/pcdesign/index.php/editorial/menu-features/10179-pcb-design-1507",
    quote="I = a * d 3/2 [Eq. 1] where d is the diameter of the wire in inches; a is a constant (10244 for copper), and I "
    "is the fusing current in amps.",
)
_HEAT = Source(
    cite="D. G. Brooks and J. Adam, “Who Were Preece and Onderdonk?”, Printed Circuit Design & Fab, 29 June 2015",
    url="https://pcdandf.com/pcdesign/index.php/editorial/menu-features/10179-pcb-design-1507",
    quote="The joule heating of a conductor by electrical current is R *I 2 * Δt, where R is resistance in ohms; I is "
    "current in amps, and Δt is the time in seconds the trace is heated.",
)
_ONDERDONK = Source(
    cite="D. G. Brooks, “Onderdonk's and Preece's Equations: How Do They Compare?”, Printed Circuit Design & Fab, "
    "2 June 2023 (width and thickness in thousandths of an inch)",
    url="https://pcdandf.com/pcdesign/index.php/editorial/menu-features/17314-onderdonk-s-and-preece-s-equations-how-do-"
    "they-compare",
    quote="As an example, assume an application of a 15A current to a 1.0oz. thick, 100-mil wide copper trace. "
    "Onderdonk's equation would predict a fusing time for that trace to be: t = .0346*((1.3 * 100)/15)2 = 2.6 seconds",
)
_SHORT = Source(
    cite="Bayerische Kabelwerke AG, “Strombelastbarkeit PVC-isolierte Niederspannungskabel”, TD04DE, 07/2022, the table "
    "after HD 603 S1, part 3G, table 17 (the row for copper up to 300 mm²)",
    url="https://www.bayka.de/wp-content/uploads/2022/07/TD04DE-Strombelastbarkeit-PVC-isolierte-Niederspannungskabel.pdf",
    quote="Zulässige Kurzschlusstemperatur °C … Bemessungs-Kurzzeitstromdichte in A/mm² für eine "
    "Bemessungs-Kurzschlussdauer von 1s … Leitertemperatur zu Beginn des Kurzschlusses in °C 70 60 50 40 30 20 … "
    "≤300 mm² 160 115 122 129 136 143 150",
)
_LASTING = Source(
    cite="Bayerische Kabelwerke AG, “Strombelastbarkeit PVC-isolierte Niederspannungskabel”, TD04DE, 07/2022, the table "
    "after HD 603 S1, part 3G, table 15 (copper, three cores loaded)",
    url="https://www.bayka.de/wp-content/uploads/2022/07/TD04DE-Strombelastbarkeit-PVC-isolierte-Niederspannungskabel.pdf",
    quote="Verlegung in Luft (30°C) … Zulässige Betriebstemperatur 70°C … Bemessungsstrom in A 1,5 27 19,5",
)
_INTEGRAL = Source(
    cite="German Wikipedia, “Grenzlastintegral”",
    url="https://de.wikipedia.org/wiki/Grenzlastintegral",
    quote="Da bei einem Draht oder einem Kabel Widerstand und Energie proportional mit der Länge steigen, wird das "
    "Schmelzintegral unabhängig von der Länge und hängt nur noch vom Leiterquerschnitt und vom Leitermaterial ab.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_RISE = 0.00393
_ROOM = 20.0
_MELTS = 1084.62


def _setting(wire_mm: float, current_a: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wire, the 1.5 mm² cable and the current."""
    return {"wire_mm": wire_mm, "cable_mm2": 1.5, "current_a": current_a}


def _least(ends: str) -> float:
    """The least current that brings the 0.5 mm wire ("melt_s") or the cable ("cable_s") to its end, found by halving."""
    low, high = engine.LEAST_A, engine.MOST_A
    for _ in range(60):
        middle = (low + high) / 2
        reached = getattr(engine.figures(engine.Setup(current_a=middle)), ends) is not None
        low, high = (low, middle) if reached else (middle, high)
    return high


def _melt(wire_mm: float, current_a: float) -> float:
    return engine.figures(engine.Setup(wire_mm=wire_mm, current_a=current_a)).melt_s or math.nan


def _preece() -> float:
    """10244 · (0.5/25.4)^1.5 = 28.29 A."""
    return 10_244 * (0.5 / 25.4) ** 1.5


def _onderdonk() -> float:
    """0.0346 · (A/I)², A in square thousandths of an inch: 0.19635 mm² are 304.3, at 1000 A 3.2 ms."""
    return 1000 * 0.0346 * (math.pi / 4 * (0.5 / 0.0254) ** 2 / 1000) ** 2


def _summed() -> float:
    """The time to the melting point at twice Preece's current, by the heat balance summed over the temperature
    (Simpson's rule): dt = C·dθ / (I²·R₀·(1 + α·θ) − G·θ), with G so that Preece's current holds the melting point."""
    area = math.pi / 4 * 0.0005**2
    ohm = 1 / 58.0e6 / area
    heat = 8935 * 24.440 / 0.063546 * area
    top = _MELTS - _ROOM
    loss = _preece() ** 2 * ohm * (1 + _RISE * top) / top
    power = (2 * _preece()) ** 2 * ohm
    n = 2000
    each = [heat / (power * (1 + _RISE * top * k / n) - loss * top * k / n) for k in range(n + 1)]
    return top / n / 3 * (each[0] + each[-1] + 4 * sum(each[1:-1:2]) + 2 * sum(each[2:-1:2]))


CASES: tuple[Case, ...] = (
    Case(
        key="preece",
        unit="A",
        expected=_preece,
        measured=lambda: _least("melt_s"),
        tolerance=1e-9,
        sources=(_PREECE,),
        setting=_setting(0.5, 29.0),
    ),
    Case(
        key="onderdonk",
        unit="ms",
        expected=_onderdonk,
        measured=lambda: 1000 * _melt(0.5, 1000.0),
        # Brooks rounds his constant and takes slightly other values for copper.
        tolerance=0.01,
        sources=(_ONDERDONK,),
        setting=_setting(0.5, 1000.0),
    ),
    Case(
        key="second",
        unit="s",
        # 150 A/mm² · 1.5 mm² = 225 A for one second.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Setup(wire_mm=1.5, current_a=225.0)).cable_s or math.nan,
        # The table is in whole amperes, reckoned without a loss and with slightly other values for copper.
        tolerance=0.02,
        sources=(_SHORT,),
        setting=_setting(1.5, 225.0),
    ),
    Case(
        key="sixteen",
        unit="",
        # Twice the thickness, four times the cross-section, the integral with its square.
        expected=lambda: 16.0,
        measured=lambda: _melt(1.0, 1000.0) / _melt(0.5, 1000.0),
        # The thicker wire takes sixteen times as long, and loses a little heat in it.
        tolerance=0.01,
        sources=(_INTEGRAL,),
        setting=_setting(1.0, 1000.0),
    ),
    Case(
        key="lasting",
        unit="A",
        # 19.5 A hold 40 K over the air; 140 K need √(140/40 · R(70)/R(160)) times as much: 32.05 A.
        expected=lambda: 19.5 * math.sqrt(140 / 40 * (1 + _RISE * 50) / (1 + _RISE * 140)),
        measured=lambda: _least("cable_s"),
        tolerance=1e-9,
        sources=(_LASTING, _SHORT),
        derived=True,
        setting=_setting(0.8, 33.0),
    ),
    Case(
        key="double",
        unit="s",
        expected=_summed,
        measured=lambda: _melt(0.5, 2 * _preece()),
        tolerance=1e-9,
        sources=(_HEAT, _PREECE),
        derived=True,
        setting=_setting(0.5, 2 * _preece()),
    ),
)
