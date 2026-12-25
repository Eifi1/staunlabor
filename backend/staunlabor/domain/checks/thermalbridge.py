"""Heat finds the gap, checked: the thermal transmittance of the cavity wall that Wikipedia works out, 0.61 W/(m²·K); the
surface at 14.5 °C on which the air of a room at 22 °C reaches 80 %, and the 11 °C at which it drops water, both from the
Austrian mould guide; and by hand the same wall's inner face, the loss of a wall without a gap against the grid, and the
usual sum, strip by strip, for a steel plate (derived).

All sources were read on 2026-12-25. ISO 6946 and ISO 10211 themselves are sold, not read; the resistances of the
surfaces are Wikipedia's. The second test case of ISO 10211, as SimScale and QuickField print it, holds the grid with a
real gap in ``tests/unit/test_experiment_thermalbridge.py``: its little aluminium profile cannot be set on the page.

There is no time loop: the page draws the browser port (``simulate/thermalbridge.ts``), held to this engine by
``simulate/cases``. The expected values are worked by hand from the sources' numbers.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wall_insulation as engine

_WALL = Source(
    cite="Wikipedia, “Thermal transmittance”, §Calculating thermal transmittance",
    url="https://en.wikipedia.org/wiki/Thermal_transmittance",
    quote="Outside surface 0.04 K⋅m²/W; 0.10 m Clay bricks 0.77 W/(m⋅K); 0.05 m Glasswool 0.04 W/(m⋅K); 0.10 m Concrete "
    "blocks 1.13 W/(m⋅K); Inside surface 0.13 K⋅m²/W. In this example the total insulance is 1.64 K⋅m²/W. … The thermal "
    "transmittance of this structure is therefore 0.61 W/(m²⋅K).",
)
_LOSS = Source(
    cite="Wikipedia, “Thermal transmittance”, §U-value",
    url="https://en.wikipedia.org/wiki/Thermal_transmittance",
    quote="Φ = A × U × (T₁ - T₂) where Φ is the heat transfer in watts, U is the thermal transmittance, …",
)
_GUIDE_URL = "https://www.bmluk.gv.at/dam/jcr:734ddec8-182d-4908-a6e8-8402d687c4f6/Schimmelleitfaden_2019.pdf"
_GUIDE_AIR = Source(
    cite="Bundesministerium für Nachhaltigkeit und Tourismus (Austria), Leitfaden zur Vorbeugung, Erfassung und Sanierung "
    "von Schimmelbefall in Gebäuden, 2019, pp. 49–50",
    url=_GUIDE_URL,
    quote="Die Luft in einem Raum mit beispielsweise 22 °C und einem Wassergehalt von 10 g/m³ weist eine relative "
    "Luftfeuchte von 50 % auf … (für dieses Beispiel sei eine Oberflächentemperatur von 14,5 °C angenommen) … In Wandnähe "
    "liegt somit eine höhere relative Luftfeuchte von 80 % vor, was ein Schimmelwachstum begünstigt. … das Erreichen des "
    "Taupunktes (bei ca. 11 °C; Punkt C)",
)
_GUIDE_FACE = Source(
    cite="The same guide, §3.1.1, the inner surface's temperature",
    url=_GUIDE_URL,
    quote="Θsi = Θi – U Rsi (Θi – Θe)",
)
_PARALLEL = Source(
    cite="Wikipedia, “R-value (insulation)”",
    url="https://en.wikipedia.org/wiki/R-value_(insulation)",
    quote="To account for other components in a wall such as framing, first calculate the U-value (= 1/R-value) of each "
    "component, then the area-weighted average U-value.",
)

#: The sources' numbers, written out again by hand: the leaves' and surfaces' resistances together, m²·K/W.
_LEAVES = 0.13 + 0.10 / 1.13 + 0.10 / 0.77 + 0.04


def _figures(wall: engine.Wall) -> engine.WallFigures:
    return engine.figures(wall, engine.field(wall))


#: Wikipedia's wall; the page's wall without a gap; the guide's room before the page's wall; a plate of steel, 1 cm.
_CAVITY = engine.Wall(wool_cm=5.0, bridge="none")
_PLAIN = engine.Wall(bridge="none")
_ROOM = engine.Wall(inside_c=22.0)
_STEEL = engine.Wall(bridge="steel", width_cm=1.0)

CASES: tuple[Case, ...] = (
    Case(
        key="cavity",
        unit="W/(m²·K)",
        expected=lambda: 0.61,
        measured=lambda: _figures(_CAVITY).plain_u,
        # Two digits in the source: half a unit of the last is 0.8 %.
        tolerance=0.008,
        sources=(_WALL,),
        setting=asdict(_CAVITY),
    ),
    Case(
        key="mould",
        unit="°C",
        expected=lambda: 14.5,
        measured=lambda: _figures(_ROOM).mould_c,
        # Half a unit of the source's last digit is 0.3 %.
        tolerance=0.0035,
        sources=(_GUIDE_AIR,),
        setting=asdict(_ROOM),
    ),
    Case(
        key="dew",
        unit="°C",
        expected=lambda: 11.0,
        measured=lambda: _figures(_ROOM).dew_c,
        # “About 11 °C” in the source: half a degree is 4.5 %.
        tolerance=0.045,
        sources=(_GUIDE_AIR,),
        setting=asdict(_ROOM),
    ),
    Case(
        key="face",
        unit="°C",
        expected=lambda: 20 - 0.13 / (_LEAVES + 0.05 / 0.04) * 25,
        measured=lambda: engine.field(_CAVITY).face_c[0],
        tolerance=1e-6,
        sources=(_GUIDE_FACE, _WALL),
        derived=True,
        setting=asdict(_CAVITY),
    ),
    Case(
        key="plain",
        unit="W",
        expected=lambda: 2.5 * 25 / (_LEAVES + 0.10 / 0.04),
        measured=lambda: engine.field(_PLAIN).heat_w,
        tolerance=1e-6,
        sources=(_LOSS, _WALL),
        derived=True,
        setting=asdict(_PLAIN),
    ),
    Case(
        key="strips",
        unit="W",
        expected=lambda: 25 * (0.01 / (0.13 + 0.30 / 50 + 0.04) + 2.49 / (_LEAVES + 0.10 / 0.04)),
        measured=lambda: _figures(_STEEL).strips_w,
        tolerance=1e-6,
        sources=(_PARALLEL, _WALL),
        derived=True,
        setting=asdict(_STEEL),
    ),
)
