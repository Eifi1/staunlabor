"""The lake for a battery, checked: Nant de Drance's 20 million kWh from its lake and its
head, its cycle's 81.6 per cent, a town's day from the ElCom's typical household, the height
lost in a pipe by Darcy and Weisbach, the most a pipe gives, and what a plant that runs
round the clock leaves over at night.

The machine's 0.9 is chosen near the operator's own cycle, so ``cycle`` shows that the choice
fits and ``nant`` tests it on another figure. The federal list has a head averaged over the
lakes' levels; which one the operator used is not said. The expected values are the
sources' numbers or their formulas worked by hand, never the engine's.

There is no time loop to check: the page draws the browser port
(``simulate/reservoir.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pumped_storage as engine

_OPERATOR = Source(
    cite="Nant de Drance SA, “The pumped storage power plant”, §Vieux Emosson dam",
    url="https://www.nant-de-drance.ch/en/the-power-plant",
    quote="It has a storage capacity of 25 million m3 of water, which corresponds to 20 million kWh of energy.",
)
_WASTA = Source(
    cite="Swiss Federal Office of Energy, “Statistics on hydropower plants (WASTA)”, no. 506850, Nant de Drance",
    url="https://api.geo.admin.ch/rest/services/energie/MapServer/ch.bfe.statistik-wasserkraftanlagen/506850/"
    "extendedHtmlPopup?lang=en",
    quote="Mittlere Fallhöhe Brutto 323 m",
)
_HYDRO = Source(
    cite="Wikipedia, “Hydropower”, §Calculating the amount of available power",
    url="https://en.wikipedia.org/wiki/Hydropower",
    quote="To illustrate, the power output of a turbine that is 85% efficient, with a flow rate of 80 cubic metres per "
    "second (2800 cubic feet per second) and a head of 145 metres, is about 97 megawatts",
)
_CYCLE = Source(
    cite="Nant de Drance SA, Rapport annuel 2024, « Rapport d’activité »",
    url="https://reports.nant-de-drance.ch/24/app/uploads/250428_NdD_Rapport-annuel_fr.pdf",
    quote="Avec 81.6 %, le rendement du cycle de pompage-turbinage est plus élevé que la valeur attendue de 80 %.",
)
_HOUSEHOLD = Source(
    cite="ElCom, Wegleitung zur Tarifdeklaration für Tarife 2027, Verbrauchsprofile",
    url="https://www.elcom.admin.ch/dam/de/sd-web/r2cyvoFjFaT1/"
    "Wegleitung%20zur%20Tarifdeklaration%20f%C3%BCr%20Tarife%202027%20-%20DE.pdf",
    quote="H4: 4'500 kWh/Jahr: 5-Zimmerwohnung mit Elektroherd und Tumbler (ohne Elektroboiler)",
)
_DARCY = Source(
    cite="Wikipedia, “Darcy–Weisbach equation”, §In terms of volumetric flow",
    url="https://en.wikipedia.org/wiki/Darcy%E2%80%93Weisbach_equation",
    quote="S = f_D · 8/(π² g) · Q²/D_c⁵",
)
_ROUGH = Source(
    cite="Wikipedia, “Darcy friction factor formulae”, §Colebrook–White equation",
    url="https://en.wikipedia.org/wiki/Darcy_friction_factor_formulae",
    quote="1/√f = −2 log(ε/(3.7 D_h) + 2.51/(Re √f))",
)
_NIGHT = Source(
    cite="Wikipedia (de), “Pumpspeicherkraftwerk”, Einleitung",
    url="https://de.wikipedia.org/wiki/Pumpspeicherkraftwerk",
    quote="So wird in nachfrageschwachen Zeiten ein Überangebot von elektrischer Energie im Stromnetz aufgenommen und "
    "bei Spitzenlast wieder ins Netz abgegeben.",
)

_G0 = 9.80665
#: Two shafts of 7 m have the cross-section of one of 9.9 m; a town of a million households.
_NANT = engine.Works(homes=1_000_000.0, volume_mm3=25.0, head_m=323.0, pipe_m=9.9)
_PAGE = engine.Works()
_STEADY = engine.Works(source="steady", supply=1.0)


def _setting(w: engine.Works) -> dict[str, float | str]:
    return {key: value if isinstance(value, str) else float(value) for key, value in asdict(w).items()}


def _rough() -> float:
    """1/√f with Re → ∞, 3 m wide, 0.5 mm rough: 1/8.6927² = 0.013234."""
    return 1 / (2 * math.log10(3.7 * 3.0 / 0.0005)) ** 2


def _loss_100() -> float:
    """0.013234 · 8/(π² · 9.80665) · 100²/3⁵ · 1200 m = 54.0 m."""
    return _rough() * 8 / (math.pi**2 * _G0) * 100.0**2 / 3.0**5 * 1200


def _left_over() -> float:
    """The mean less the use, where it is less, summed over the day second by second, GWh."""
    mean = 100_000 * 4500 / 8760 / 1e6
    total = 0.0
    for s in range(86_400):
        hour = (s + 0.5) / 3600
        wave = 0.25 * math.cos(math.pi * (hour - 16) / 12) + 0.15 * math.cos(math.pi * (hour - 7.5) / 6)
        total += max(0.0, -wave)
    return mean * total / 3600


CASES: tuple[Case, ...] = (
    Case(
        key="nant",
        unit="GWh",
        # 0.9 · 1000 · 9.80665 · 25·10⁶ · 323 J = 71.3 TJ = 19.8 GWh, the operator's 20 rounded.
        expected=lambda: 20.0,
        measured=lambda: engine.figures(_NANT).lake_gwh,
        tolerance=0.015,
        sources=(_OPERATOR, _WASTA, _HYDRO),
        setting=_setting(_NANT),
    ),
    Case(
        key="cycle",
        unit="",
        expected=lambda: 0.816,
        measured=lambda: engine.figures(_NANT).cycle or 0.0,
        # 0.9 is a round number, and the pipe takes a little more.
        tolerance=0.015,
        sources=(_CYCLE,),
        setting=_setting(_NANT),
    ),
    Case(
        key="town",
        unit="GWh",
        # 100 000 · 4500 kWh / 365 = 1 232 877 kWh.
        expected=lambda: 100_000 * 4500 / 365 / 1e6,
        measured=lambda: engine.figures(_PAGE).used_gwh,
        # The cosines cancel over the day: rounding only.
        tolerance=1e-12,
        sources=(_HOUSEHOLD,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="friction",
        unit="m",
        expected=_loss_100,
        measured=lambda: engine.pipe_k(_PAGE.pipe_m, engine.LENGTHS * _PAGE.head_m) * 100.0**2,
        # By the flow here, by the speed in the engine: rounding only.
        tolerance=1e-12,
        sources=(_DARCY, _ROUGH),
        setting=_setting(_PAGE),
    ),
    Case(
        key="most",
        unit="MW",
        # k = 54.02 m / (100 m³/s)²; Q = √(400/3k) = 157.1 m³/s; 0.9 · ρ · g · Q · 2/3 · 400 m.
        expected=lambda: 0.9 * 1000 * _G0 * math.sqrt(400 / (3 * _loss_100() / 1e4)) * (2 / 3) * 400 / 1e6,
        measured=lambda: engine.figures(_PAGE).most_mw,
        tolerance=1e-12,
        sources=(_HYDRO, _DARCY),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="night",
        unit="GWh",
        expected=_left_over,
        measured=lambda: engine.figures(_STEADY).pumped_gwh,
        # Five minutes a step here, a second there.
        tolerance=1e-3,
        sources=(_NIGHT, _HOUSEHOLD),
        setting=_setting(_STEADY),
        derived=True,
    ),
)
