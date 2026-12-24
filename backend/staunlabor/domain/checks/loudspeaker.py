"""A coil that sings, checked: the maker's own table for the driver in a closed box of 20 L, its resonance and its
quality; the maker's loudness; the largest resistance at the resonance and the share of the power that becomes sound,
by the formulas of Wikipedia's "Thiele/Small parameters"; and the box without a hump, derived.

The maker gives the closed box twice: 61 Hz and 0.88 in its table and in its data sheet of 2015, but 57 Hz and 0.74 in
the running text above the table, which says of no filling or other box. The table is the one its own figures lead to
(36 Hz and 0.52 times the root of 1 + 38/20), and the one used here.

The engine reads the driver's figures from the same page, so the two box cases check how the air's spring is added,
not the driver. What is measured is the engine's :func:`figures`, the numbers the page shows through the browser port.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import loudspeaker_coil as engine

_URL_MAKER = "https://www.visaton.de/en/products/drivers/woofers/w-170-s-8-ohm"
_URL_TS = "https://en.wikipedia.org/wiki/Thiele/Small_parameters"

_BOX = Source(
    cite="Visaton, “W 170 S – 8 Ohm”, Recommended cabinets",
    url=_URL_MAKER,
    quote="Volume/Principle … fc/QTC … 20 l/closed … 61 Hz/0,88",
)
_DATA = Source(
    cite="Visaton, “W 170 S – 8 Ohm”, Technical Data",
    url=_URL_MAKER,
    quote="Mean sound pressure level 86 dB (1 W/1 m) … Excursion limit +/−10 mm … Resonance frequency fs 36 Hz … D.C. "
    "resistance Rdc 5.9 Ohm … Mechanical Q factor Qms 2.43 … Electrical Q factor Qes 0.66 … Total Q factor Qts 0.52 … "
    "Equivalent volume Vas 38 l … Effective piston area Sd 129 cm²",
)
_WATT = Source(
    cite="Wikipedia, “Thiele/Small parameters”, §Qualitative descriptions, Sensitivity",
    url=_URL_TS,
    quote="Usually this is specified at an input of 1 watt or 2.83 volts (2.83 volts = 1 watt into an 8-ohm load) at a "
    "distance of one metre.",
)
_PEAK = Source(
    cite="Wikipedia, “Thiele/Small parameters”, §Other parameters",
    url=_URL_TS,
    quote=r"Z_{\rm max} – The impedance of the driver at f_{\rm s}, used when measuring Q_{\rm es} and Q_{\rm ms}. "
    r"Z_{\rm max} = R_e\left(1+\frac{Q_{\rm ms}}{Q_{\rm es}}\right)",
)
_SHARE = Source(
    cite="Wikipedia, “Thiele/Small parameters”, §Other parameters",
    url=_URL_TS,
    quote=r"\eta_0 = \left(\frac{4 \cdot \pi^2 \cdot f_{\rm s}^3 \cdot V_{\rm as}}{c^3 \cdot Q_{\rm es}}\right)"
    r"\times100\%",
)
_SPRING = Source(
    cite="Wikipedia, “Thiele/Small parameters”, §Qualitative descriptions, V_as",
    url=_URL_TS,
    quote="It represents the volume of air that has the same stiffness as the driver's suspension when acted on by a "
    "piston of the same area (S_d) as the cone.",
)
_FLAT = Source(
    cite="Wikipedia, “Q factor”, §Quality factors of common systems",
    url="https://en.wikipedia.org/wiki/Q_factor",
    quote="A second-order Butterworth filter (i.e., continuous-time filter with the flattest passband frequency "
    "response) is underdamped; Q = 1/√2.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {"volts": 2.83, "tone_hz": 50.0, "mount": "box", "box_l": 20.0, "magnet": 1.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="box_tone",
        unit="Hz",
        expected=lambda: 61.0,
        measured=lambda: engine.figures(engine.Setup()).resonance_hz,
        # The maker rounds to a whole hertz.
        tolerance=0.01,
        sources=(_BOX, _DATA),
        setting=_setting(),
    ),
    Case(
        key="box_quality",
        unit="",
        expected=lambda: 0.88,
        measured=lambda: engine.figures(engine.Setup()).quality,
        # The maker rounds to a hundredth.
        tolerance=0.01,
        sources=(_BOX, _DATA),
        setting=_setting(),
    ),
    Case(
        key="loudness",
        unit="dB",
        expected=lambda: 86.0,
        measured=lambda: engine.figures(engine.Setup(tone_hz=500.0)).level_db,
        # 1.6 dB apart: the sheet's figure is a mean over measured tones, and the wire is 5.9 ohms, not 8.
        tolerance=0.02,
        sources=(_DATA, _WATT),
        setting=_setting(tone_hz=500.0),
    ),
    Case(
        key="peak",
        unit="Ω",
        # 5.9 · (1 + 2.43/0.66): 27.6 Ω.
        expected=lambda: 5.9 * (1 + 2.43 / 0.66),
        measured=lambda: engine.figures(engine.Setup(tone_hz=36.0, mount="wall")).ohms,
        tolerance=1e-6,
        sources=(_PEAK, _DATA),
        setting=_setting(tone_hz=36.0, mount="wall"),
    ),
    Case(
        key="share",
        unit="%",
        # 4π² · 36³ · 0.038/(346.1³ · 0.66): 0.256 %.
        expected=lambda: 100 * 4 * math.pi**2 * 36**3 * 0.038 / (346.1**3 * 0.66),
        measured=lambda: 100 * engine.figures(engine.Setup(tone_hz=500.0, mount="wall")).efficiency,
        # The formula holds far above the resonance; at 500 Hz the coil's own voltage still counts for 0.6 %.
        tolerance=0.01,
        sources=(_SHARE, _DATA),
        setting=_setting(tone_hz=500.0, mount="wall"),
    ),
    Case(
        key="flat_box",
        unit="L",
        # Q_ts = 2.43 · 0.66/3.09 = 0.519; (0.7071/0.519)² = 1.856; 38/0.856 = 44.4 L.
        expected=lambda: 38 / (0.5 * (1 / 2.43 + 1 / 0.66) ** 2 - 1),
        measured=lambda: engine.figures(engine.Setup(box_l=44.4)).flat_box_l or 0.0,
        tolerance=1e-6,
        sources=(_FLAT, _SPRING, _DATA),
        derived=True,
        setting=_setting(box_l=44.4),
    ),
)
