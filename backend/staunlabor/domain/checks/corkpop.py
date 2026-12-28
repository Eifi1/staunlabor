"""The pop of the cork, checked against what was measured and worked out in Reims: the pressure in a bottle of 20 °C, how cold the gas of a
bottle of 30 °C gets, that the gas of one of 6 °C stays just too warm to freeze, how long the jet stays faster than sound, and how fast the
cork flies. The neck's tone is derived: no measurement on champagne was found.

The task's Wikipedia articles hold no figure of the pop; the three papers of Liger-Belair and others were read whole, and the paper of Wagner,
Braun and Scheichl (arXiv 2312.12271). Of Koch and others only the abstract and the publisher's release were read.

The expected values are the papers', or their numbers worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cork_pop as engine

_URL_2019 = "https://doi.org/10.1126/sciadv.aav5528"
_CITE_2019 = (
    "G. Liger-Belair, D. Cordier, R. Georges, “Under-expanded supersonic CO2 freezing jets during champagne cork popping”, "
    "Science Advances 5, eaav5528 (2019)"
)
_URL_2017 = "https://doi.org/10.1038/s41598-017-10702-6"
_CITE_2017 = (
    "G. Liger-Belair, D. Cordier, J. Honvault, C. Cilindre, “Unveiling CO2 heterogeneous freezing plumes during champagne cork popping”, "
    "Scientific Reports 7, 10938 (2017)"
)


def _paper(quote: str) -> Source:
    return Source(cite=_CITE_2019, url=_URL_2019, quote=quote)


_BOTTLE = _paper(
    "the volume VG of gas phase in the headspace under the cork is close to 25 ml, whereas the volume VL of champagne (i.e., the liquid phase) "
    "is 75 cl"
)
_ADIABATIC = _paper(
    "The drop of temperature experienced by the CO2/H2O gas mixture, initially under pressure in the bottleneck and freely expanding above the "
    "bottleneck, classically obeys the following equation"
)
_SHARE = Source(
    cite="G. Liger-Belair, M. Bourget, C. Cilindre, H. Pron, G. Polidori, “Champagne cork popping revisited through high-speed infrared "
    "imaging: The role of temperature”, Journal of Food Engineering 116, 78 (2013)",
    url="https://doi.org/10.1016/j.jfoodeng.2012.11.006",
    quote="Only a small fraction of the total energy released while cork popping was found to be converted into the form of cork’s kinetic "
    "energy (only about 5%), whatever the champagne temperature.",
)
_PIPE = Source(
    cite="Wikipedia, “Acoustic resonance”, §Closed at one end",
    url="https://en.wikipedia.org/wiki/Acoustic_resonance",
    quote="where v is the speed of sound, L is the length of the resonant tube, d is the diameter of the tube, f is the resonant sound "
    "frequency",
)
_KOCH = Source(
    cite="M. Koch and others, “On the popping sound and liquid sloshing when opening a beer bottle”, Physics of Fluids 37 (2025), abstract",
    url="https://doi.org/10.1063/5.0248739",
    quote="Simple resonator models can fairly reproduce the observed frequencies if adiabatic expansion cooling of the gas is taken into "
    "account.",
)
_NECK = Source(
    cite="L. Wagner, S. Braun, B. Scheichl, “Simulating the opening of a champagne bottle”, Flow 3, E40 (2023), §2.2",
    url="https://arxiv.org/abs/2312.12271",
    quote="We obtained the geometrical data by measuring customary sparkling-wine bottles and the associated stoppers",
)


def _tone_by_hand() -> float:
    """At 20 °C: Henry's constant, the pressure, the cold, the sound in it, the cone's length found by halving, and a quarter of a wave."""
    kelvin, gas = 293.15, 8.314462618
    henry = 1.21 / 44 / 100 * math.exp(24_800 / gas * (298 - kelvin) / (298 * kelvin))
    held = henry * gas * kelvin * 750e-6
    pressure = 0.2 * gas * kelvin * held / (25e-6 + held) ** 2
    cold = kelvin / (pressure / 1e5) ** (3 / 13)
    low, high = 0.0, 0.2
    for _ in range(60):
        middle = (low + high) / 2
        foot = 0.009 + 0.0391 * middle
        if math.pi * middle / 3 * (0.009**2 + 0.009 * foot + foot**2) < 25e-6:
            low = middle
        else:
            high = middle
    return math.sqrt(1.3 * gas * cold / 0.044) / 4 / (low + 0.3 * 0.018)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: 20 °C, 25 mL of gas, the cork just out, and what the case changes."""
    return {"temperature_c": 20.0, "headspace_ml": 25.0, "time_ms": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="pressure",
        unit="bar",
        expected=lambda: 7.5,
        measured=lambda: engine.figures(engine.Setup()).pressure_bar,
        # "approximately 7.5": two digits.
        tolerance=0.01,
        sources=(
            _paper(
                "In the range of temperatures between 20° and 30°C, the pressure of the gas mixture in the headspace of the sealed bottles ranges "
                "between approximately 7.5 and 10.2 bar"
            ),
            _BOTTLE,
        ),
        setting=_setting(),
    ),
    Case(
        key="cold",
        unit="K",
        # Table 1: a bottle of 303 K, its gas after expansion 177.1 K.
        expected=lambda: 177.1,
        measured=lambda: engine.figures(engine.Setup(temperature_c=30.0)).gas_c + engine.ZERO_K,
        tolerance=0.002,
        sources=(
            _paper(
                "At the temperatures reached by the CO2/H2O gas mixture after adiabatic expansion (−89° and −95°C, respectively, whether the "
                "bottle’s temperature is 20° or 30°C)"
            ),
            _ADIABATIC,
        ),
        setting=_setting(temperature_c=30.0),
    ),
    Case(
        key="frost",
        unit="",
        # Table 1 of 2017: the saturation ratio of carbon dioxide after expansion from 279 K.
        expected=lambda: 0.92,
        measured=lambda: engine.figures(engine.Setup(temperature_c=6.0)).frost,
        # The table's pressures and temperatures are rounded; the ratio changes by 7 % a degree.
        tolerance=0.02,
        sources=(
            Source(
                cite=_CITE_2017,
                url=_URL_2017,
                quote="For bottles stored at 6 °C, after adiabatic expansion, the saturation ratio of gas-phase CO2 remains lower than unity. CO2 is "
                "therefore simply unable to undergo a phase change, from gas to dry ice.",
            ),
        ),
        setting=_setting(temperature_c=6.0, time_ms=2.0),
    ),
    Case(
        key="jet",
        unit="ms",
        expected=lambda: 0.75,
        measured=lambda: engine.figures(engine.Setup()).end_ms,
        tolerance=0.01,
        sources=(
            _paper(
                "the characteristic time needed to decrease the reservoir–to–ambient pressure ratio below the critical ratio needed to reach Mach 1 "
                "(equal to 1.83 for gas-phase CO2) is equal to 750 μs for the bottle stored at 20°C and to 920 μs for the bottle stored at 30°C"
            ),
            _BOTTLE,
        ),
        setting=_setting(time_ms=2.0),
    ),
    Case(
        key="cork",
        unit="m/s",
        expected=lambda: 15.0,
        measured=lambda: engine.figures(engine.Setup()).cork_m_s,
        # "about 5 %" and "≈15 m/s": the share alone, 4.5 to 5.5 %, leaves 5 % of the speed open.
        tolerance=0.05,
        sources=(
            _paper(
                "in the presence of the cork, which is flying with a velocity (≈15 m s−1) much less than that of the jet"
            ),
            _SHARE,
        ),
        setting=_setting(),
    ),
    Case(
        key="tone",
        unit="Hz",
        expected=_tone_by_hand,
        measured=lambda: engine.figures(engine.Setup()).tone_hz,
        tolerance=1e-9,
        sources=(_PIPE, _KOCH, _NECK),
        derived=True,
        setting=_setting(),
    ),
)
