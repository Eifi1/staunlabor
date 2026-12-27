"""Atoms take whole portions only, checked: the first drop at 4.9 volts; the distance from drop to drop against the mean
of a measured curve; the wave of mercury's light against the line Franck and Hertz name; the speed that goes with 4.9
electronvolts; neon's first layer of light midway at 37.4 volts; and the part that reaches the plate at 6.9 volts in a
thin vapour, worked out by hand (derived).

Read on 2026-12-25: Franck and Hertz's first paper of 1914 in a scan, Rapior, Sengstock and Baev (2006) whole, Wikipedia's
"Franck–Hertz experiment". Franck and Hertz's second paper of 1914, on the light, was not read. The page draws the browser
port (``simulate/franckhertz.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import franck_hertz as engine

_WIKI = "https://en.wikipedia.org/wiki/Franck%E2%80%93Hertz_experiment"
_SCAN = (
    "https://web.archive.org/web/20170202002826/https://www.dpg-physik.de/presse/veranstaltungen/tagungen/2014/pdf/"
    "Franck-Hertz-Experiment-VH1914.pdf"
)
_CITE_1914 = (
    "J. Franck, G. Hertz, “Über Zusammenstöße zwischen Elektronen und den Molekülen des Quecksilberdampfes und die "
    "Ionisierungsspannung desselben”, Verhandlungen der Deutschen Physikalischen Gesellschaft 16 (1914) 457–467"
)
_CITE_2006 = (
    "G. Rapior, K. Sengstock, V. Baev, “New features of the Franck-Hertz experiment”, American Journal of Physics 74 "
    "(2006) 423–428"
)

_DROP = Source(
    cite="Wikipedia, “Franck–Hertz experiment”, §Experiment",
    url=_WIKI,
    quote="At 4.9 volts the current drops sharply, almost back to zero. The current then increases steadily once again as "
    "the voltage is increased further, until 9.8 volts is reached (exactly 4.9+4.9 volts). At 9.8 volts a similar sharp "
    "drop is observed.",
)
_MAXIMA = Source(
    cite=f"{_CITE_1914}, p. 463",
    url=_SCAN,
    quote="Die Werte für den Abstand zweier benachbarter Maxima liegen sämtlich zwischen 4,8 und 5,0 Volt, so daß wir "
    "4,9 Volt als den richtigsten Wert für die Ionisierungsspannung des Quecksilberdampfes ansehen können.",
)
_DIPS = Source(
    cite=f"{_CITE_2006}, §II",
    url="https://doi.org/10.1119/1.2174033",
    quote="The separation between the 4th and the 12th dip is 39.1 V. The first three dips are not very well defined and "
    "are excluded from the data analysis. The mean spacing is (39.1 V)/8 = 4.89 V and is larger than the first excitation "
    "energy in mercury, 4.67 eV. … The spacing between the 4th and the 5th minimum is 4.78 eV, whereas the spacing between "
    "the 11th and the 12th minimum is 5.03 eV.",
)
_LINE = Source(
    cite=f"{_CITE_1914}, p. 467",
    url=_SCAN,
    quote="Es wird gezeigt, daß die Energie eines 4,9-Voltstrahles genau gleich einem Energiequantum der "
    "Quecksilberresonanzlinie 253,6 μμ ist.",
)
_SPEED = Source(
    cite="Wikipedia, “Franck–Hertz experiment”, §Modelling of electron collisions with atoms",
    url=_WIKI,
    quote="When the speed of the electron exceeds about 1.3 million metres per second, collisions with a mercury atom become "
    "inelastic. This speed corresponds to a kinetic energy of 4.9 eV, which is deposited into the mercury atom.",
)
_NEON = Source(
    cite="Wikipedia, “Franck–Hertz experiment”, §Experiment with neon",
    url=_WIKI,
    quote="With neon, the Franck–Hertz voltage interval is 18.7 volts, and an orange glow appears near the grid when 18.7 "
    "volts is applied. … At 37.4 volts two distinct glows will be visible: one midway between the cathode and grid, and one "
    "right at the accelerating grid.",
)
_GAP = Source(
    cite=f"{_CITE_2006}, §II",
    url="https://doi.org/10.1119/1.2174033",
    quote="The distance between the cathode and grid G2 is L = 7 mm.",
)
_HOLD = Source(
    cite=f"{_CITE_2006}, §I",
    url="https://doi.org/10.1119/1.2174033",
    quote="Electrons with an energy less than eU3 are unable to reach the anode and are collected by the grid G2 instead.",
)

_PAGE = engine.Tube()


def _setting(**changed: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's tube and what the case changes."""
    page: dict[str, float | str] = {"gas": "mercury", "volts": 0.0, "hold_v": 1.5, "way_mm": 0.05}
    return page | changed


def _spacing() -> float:
    """The page's mean distance from one drop to the next, V."""
    found = engine.drops(_PAGE)
    return (found[-1] - found[0]) / (len(found) - 1)


def _by_hand() -> float:
    """6.9 V, 1.5 V held against, 0.5 mm to a hit: past 4.9 V on the last 2 V of the way, 2/6.9 of 7 mm."""
    unpaid = math.exp(-(2.0 / 6.9 * 7.0) / 0.5)
    return unpaid * (1 - 1.5 / 6.9) + (1 - unpaid) * (1 - 1.5 / 2.0)


CASES: tuple[Case, ...] = (
    Case(
        key="first",
        unit="V",
        expected=lambda: 4.9,
        measured=lambda: engine.drops(_PAGE)[0],
        # The curve is looked through in tenths of a volt, and 4.9 is one of them.
        tolerance=1e-9,
        sources=(_DROP,),
        setting=_setting(volts=4.9),
    ),
    Case(
        key="spacing",
        unit="V",
        # The 4th to the 12th dip of a real tube, 39.1 V for eight: 4.89 V.
        expected=lambda: 39.1 / 8,
        measured=_spacing,
        # The page's step is 4.9 to two digits; the real distances grow from 4.78 to 5.03 V about their mean.
        tolerance=0.005,
        sources=(_DIPS, _MAXIMA),
        setting=_setting(volts=40.0),
    ),
    Case(
        key="light",
        unit="nm",
        expected=lambda: 253.6,
        measured=lambda: engine.figures(_PAGE, engine.SEED).wave_nm or 0.0,
        # 4.9 eV has two digits, the line four: 253.03 against 253.6.
        tolerance=0.003,
        sources=(_LINE,),
        setting=_setting(volts=4.9),
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 1.3e6,
        measured=lambda: engine.figures(_PAGE, engine.SEED).speed_m_s or 0.0,
        # The source rounds to two digits: 1.313 million.
        tolerance=0.015,
        sources=(_SPEED,),
        setting=_setting(volts=4.9),
    ),
    Case(
        key="neon",
        unit="mm",
        # Midway along 7 mm.
        expected=lambda: 7.0 / 2,
        measured=lambda: engine.figures(engine.Tube(gas="neon", volts=37.4), engine.SEED).first_mm or 0.0,
        tolerance=1e-9,
        sources=(_NEON, _GAP),
        setting=_setting(gas="neon", volts=37.4),
    ),
    Case(
        key="share",
        unit="",
        expected=_by_hand,
        measured=lambda: engine.figures(engine.Tube(volts=6.9, way_mm=0.5), engine.SEED).share,
        # The same two groups of electrons by another hand.
        tolerance=1e-6,
        sources=(_DROP, _HOLD, _GAP),
        derived=True,
        setting=_setting(volts=6.9, way_mm=0.5),
    ),
)
