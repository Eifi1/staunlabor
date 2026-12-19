"""Fire from air, checked: Wikipedia's engine cylinder squeezed 10:1 from
300 K, against its 753 K; UCSB's fire syringe squeezed 15:1, against its
44.3 atm; the least squeeze that makes air hot enough for cotton at 455 °F
without loss (derived, Wikipedia's ``T·V^(γ−1)`` turned round); the work of a
25:1 squeeze of the page's air, against the adiabatic work integral; and a
push of twenty seconds, against Boyle's law, which a slow push should follow.

The task's references were written from memory. Wikipedia's "Fire piston"
gives cotton's 455 °F and a compression ratio "of about 25 to 1"; its tinder
"over 400 °F (260 °C)" is not used, since 400 °F is 204 °C. No source fetched
states how fast the wall takes the air's heat in a fire piston: the time
constant is the engine's own, derived, and only the slow push's case
exercises it, against Boyle's law at its slow end.

There is no route: the page draws the browser port (``simulate/piston.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows, from its Runge–Kutta
steps. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fire_piston as engine

_URL_ADIABATIC = "https://en.wikipedia.org/wiki/Adiabatic_process"
_URL_PISTON = "https://en.wikipedia.org/wiki/Fire_piston"
_URL_UCSB = "https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/52.24.html"
_CITE_UCSB = "UC Santa Barbara Physics, Lecture Demonstrations, “52.24 — Fire syringe”"

_EXAMPLE = Source(
    cite="Wikipedia, “Adiabatic process”, §Example of adiabatic compression",
    url=_URL_ADIABATIC,
    quote="The model assumptions are: the uncompressed volume of the cylinder is one litre (1 L = 1000 cm³ = "
    "0.001 m³ ); the gas within is the air consisting of molecular nitrogen and oxygen only (thus a diatomic gas "
    "with 5 degrees of freedom, and so γ = 7/5 ); the compression ratio of the engine is 10:1 (that is, the 1 L "
    "volume of uncompressed gas is reduced to 0.1 L by the piston); and the uncompressed gas is at approximately "
    "room temperature and pressure (a warm room temperature of ~27 °C, or 300 K, and a pressure of 1 bar = 100 kPa, "
    "i.e. typical sea-level atmospheric pressure). … That is a final temperature of 753 K, or 479 °C, or 896 °F, "
    "well above the ignition point of many fuels.",
)
_TV = Source(
    cite="Wikipedia, “Adiabatic process”, §Ideal gas (reversible process)",
    url=_URL_ADIABATIC,
    quote="One can also use the ideal gas law to rewrite the above relationship between P and V as P^(1−γ) T^γ = "
    "constant, T V^(γ−1) = constant. where T is the absolute or thermodynamic temperature.",
)
_UCSB = Source(
    cite=f"{_CITE_UCSB}, the text under the photograph",
    url=_URL_UCSB,
    quote="For air, γ = 1.40. From this equation, we find p1V1^γ = p2V2^γ, and p2 = p1(V1/V2)^γ. … For this "
    "compression ratio, or (V1/V2) = 15, the pressure at the bottom of your stroke is p2 = p1(15)^γ, or "
    "(1 atm)(15)^1.40 = 44.3 atm, and the temperature is T2 = (295 K)(15)^0.40 = (295 K)(2.95) = 870 K",
)
_COTTON = Source(
    cite="Wikipedia, “Fire piston”, §Principle of operation",
    url=_URL_PISTON,
    quote="Tinders that ignite at a very low temperature work best. Easily-combustible materials such as char "
    "cloth or amadou work well as tinder, and can also hold an ember. By contrast, cotton fibers ignite at 455 °F "
    "(235 °C) and will flash brightly but do not hold an ember.",
)
_WORK = Source(
    cite="Wikipedia, “Adiabatic process”, §Derivation of P–V relation and §Derivation of discrete formula and work "
    "expression",
    url=_URL_ADIABATIC,
    quote="where α is the number of degrees of freedom divided by 2 … At the same time, the work done by the "
    "pressure–volume changes as a result from this process, is equal to W = ∫ P dV (from V1 to V2) … Rearranging, "
    "W = −α P1 V1 ((V2/V1)^(1−γ) − 1).",
)
_SIZE = Source(
    cite="Wikipedia, “Fire piston”, §Description and use and §Principle of operation",
    url=_URL_PISTON,
    quote="Sizes range in length from 3 to 6 inches (7.5 to 15 cm) with a bore about 0.25 inch (6–7 mm) in "
    "diameter, to 10 to 14 inches (25 to 35 cm) with a bore about 0.5 inch (14 mm) in diameter. … Fire pistons "
    "have a compression ratio of about 25 to 1.",
)
_SLOWLY_UCSB = Source(
    cite=f"{_CITE_UCSB}, the text under the photograph",
    url=_URL_UCSB,
    quote="If you do this slowly, the heat you generate in doing this work can flow out of the gas into the wall "
    "of the tube, and the temperature remains (at least roughly) constant.",
)
_SLOWLY = Source(
    cite="Wikipedia, “Fire piston”, §Principle of operation",
    url=_URL_PISTON,
    quote="Rapid compression of a gas increases its pressure and its temperature at the same time. If this "
    "compression is done too slowly the heat will dissipate to the surroundings as the gas returns to thermal "
    "equilibrium with them.",
)
_BOYLE = Source(
    cite="Wikipedia, “Boyle's law”, §Equation",
    url="https://en.wikipedia.org/wiki/Boyle%27s_law",
    quote="Boyle's law states that when the temperature of a given mass of confined gas is constant, the product of "
    "its pressure and volume is also constant. When comparing the same substance under two different sets of "
    "conditions, the law can be expressed as: P₁V₁ = P₂V₂.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_GAMMA = 7 / 5
#: The page's piston: a bore of 6.5 mm, 10 cm of air, at 101 325 Pa and 20 °C.
_BORE_M = 0.0065
_LENGTH_M = 0.10
_ROOM_PA = 101_325.0
_ROOM_K = 293.15
#: Cotton's 455 °F in kelvin.
_COTTON_K = (455 - 32) / 1.8 + 273.15


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's piston at 20 °C, a push of
    a tenth of a second, cotton, and what the case changes."""
    out: dict[str, float | str] = {
        "bore_m": _BORE_M,
        "length_m": _LENGTH_M,
        "ratio": 3.0,
        "stroke_s": 0.1,
        "room_k": _ROOM_K,
        "wall": "cools",
        "tinder": "cotton",
    }
    out.update(values)
    return out


def _figures(**values: float | str) -> engine.PistonFigures:
    """The engine's figures for the case's setting."""
    s = _setting(**values)
    piston = engine.Piston(
        bore_m=float(s["bore_m"]),
        length_m=float(s["length_m"]),
        ratio=float(s["ratio"]),
        stroke_s=float(s["stroke_s"]),
        room_k=float(s["room_k"]),
        wall=str(s["wall"]),
    )
    return engine.figures(piston, str(s["tinder"]))


def _work_25() -> float:
    """The work on the air, the source's ``−W`` with ``α = 5/2``: 25:1, the page's 3.32 cm³ at 101 325 Pa."""
    alpha = 5 / 2
    volume = math.pi * (_BORE_M / 2) ** 2 * _LENGTH_M
    return alpha * _ROOM_PA * volume * ((1 / 25) ** (1 - _GAMMA) - 1)


def _least(ratio: float | None) -> float:
    """The least squeeze, which the cases' settings always find."""
    if ratio is None:
        raise ValueError("the case's push finds no squeeze")
    return ratio


CASES: tuple[Case, ...] = (
    Case(
        key="engine",
        unit="K",
        # 300 K · 10^(2/5) = 753.6 K: the source's "753 K".
        expected=lambda: 300.0 * 10 ** (_GAMMA - 1),
        measured=lambda: _figures(ratio=10.0, room_k=300.0, wall="insulates").peak_k,
        # 480 Runge–Kutta steps against the closed form: a hundred-millionth.
        tolerance=1e-6,
        sources=(_EXAMPLE, _TV),
        setting=_setting(ratio=10.0, room_k=300.0, wall="insulates"),
    ),
    Case(
        key="ucsb",
        unit="atm",
        # (1 atm)·15^1.40 = 44.3 atm.
        expected=lambda: 15**1.40,
        measured=lambda: _figures(ratio=15.0, room_k=295.0, wall="insulates").end_pa / _ROOM_PA,
        tolerance=1e-6,
        sources=(_UCSB,),
        setting=_setting(ratio=15.0, room_k=295.0, wall="insulates"),
    ),
    Case(
        key="cotton",
        unit="",
        # (508.15 K/293.15 K)^(5/2) = 3.956: T·V^(γ−1) held, solved for V₀/V.
        expected=lambda: (_COTTON_K / _ROOM_K) ** (1 / (_GAMMA - 1)),
        measured=lambda: _least(_figures(wall="insulates").least_ratio),
        # Forty halvings of 1 to 40 and the steps' error: a ten-millionth at most.
        tolerance=1e-6,
        sources=(_COTTON, _TV),
        derived=True,
        setting=_setting(wall="insulates"),
    ),
    Case(
        key="work",
        unit="J",
        # 5/2 · 101325 Pa · 3.318 cm³ · (25^0.4 − 1) = 2.206 J.
        expected=_work_25,
        measured=lambda: _figures(ratio=25.0, wall="insulates").work_j,
        tolerance=1e-6,
        sources=(_WORK, _SIZE),
        setting=_setting(ratio=25.0, wall="insulates"),
    ),
    Case(
        key="slow",
        unit="Pa",
        # Twice 101325 Pa: Boyle's law for a squeeze of 2:1 at the room's temperature.
        expected=lambda: 2 * _ROOM_PA,
        measured=lambda: _figures(ratio=2.0, stroke_s=20.0).end_pa,
        # A push of 20 s leaves the air 0.7 K warm, a quarter of a percent; a hundredth allowed.
        tolerance=1e-2,
        sources=(_BOYLE, _SLOWLY_UCSB, _SLOWLY),
        setting=_setting(ratio=2.0, stroke_s=20.0),
    ),
)
