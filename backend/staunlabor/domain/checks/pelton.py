"""Half as fast as the jet, checked: a bucket at a quarter of the jet's speed that turns the water right round, against
Wikipedia's efficiency; the usual bucket of 165° at half the speed, against the lab handout's power; the jet's speed
under 1869 m of water and what one of Bieudron's jets brings, against Wikipedia's article on the plant; how much faster
the wheel runs without a load, against ABB's two speeds; and a flat board's half (derived).

Read on 2026-12-25. NPTEL's lecture 26 gives its angles and formulas as pictures; the 165° in its quote is read off one.
Wikipedia's article on Bieudron cites no source for its paragraph of figures. ABB calls the water's speed 600 km/h, where
the head gives 690; its rated speed and runaway speed are the generator's, which sits on the turbine's shaft. The model has
no friction of air and bearings, so its unloaded wheel runs up to the jet's speed. How fast Bieudron's buckets are beside the
jet is not given: the case assumes the 46 % usual in practice, and the model is 16 % over (17 % allowed).

There is no time loop: the page draws the browser port (``simulate/pelton.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pelton_wheel as engine

_URL = "https://en.wikipedia.org/wiki/Pelton_wheel"
_URL_PLANT = "https://en.wikipedia.org/wiki/Bieudron_Hydroelectric_Power_Station"
_NPTEL = "https://archive.nptel.ac.in/content/storage2/courses/112104117/chapter_7"

_EFFICIENCY = Source(
    cite="Wikipedia, “Pelton wheel”, §Efficiency",
    url=_URL,
    quote="A wheel power divided by the initial jet power, is the turbine efficiency, η = 4u(Vi − u)/Vi². It is zero for "
    "u = 0 and for u = Vi. As the equations indicate, when a real Pelton wheel is working close to maximum efficiency, "
    "the fluid flows off the wheel with very little residual velocity.",
)
_FINAL = Source(
    cite="Wikipedia, “Pelton wheel”, §Final jet velocity",
    url=_URL,
    quote="In the standard reference frame (relative to the earth), the final velocity is then: "
    "Vf = (−Vi + u) + u = −Vi + 2u.",
)
_SPEED = Source(
    cite="Wikipedia, “Pelton wheel”, §Energy and initial jet velocity",
    url=_URL,
    quote="Equating these two equations and solving for the initial jet velocity (Vi) indicates that the theoretical "
    "(maximum) jet velocity is Vi = √(2gh).",
)
_LAB = Source(
    cite="Memorial University of Newfoundland, “Pelton Wheel Turbine Lab” (course 4020), Pelton Wheel Turbine Theory",
    url="https://www.engr.mun.ca/~mhinchey/4020/LAB1.pdf",
    quote="VIN = VJ   VOUT = (VJ - VB) K Cosβ + VB   where β is the bucket outlet angle. So power becomes: "
    "P = M (VJ - VB) (1 – K Cosβ) VB   The outlet angle β of the lab turbine is 165°.",
)
_ANGLE = Source(
    cite="NPTEL, “Fluid Machinery”, lecture 26",
    url=f"{_NPTEL}/7_1.html",
    quote="In practice, however, the deflection is limited to about 165° so that the water leaving a bucket may not hit "
    "the back of the following bucket.",
)
_PLANT = Source(
    cite="Wikipedia, “Bieudron Hydroelectric Power Station”, §Specifications",
    url=_URL_PLANT,
    quote="At the rated power of 423 MW each turbine operates at a head of ~1869 meters (6130 feet) and a flow rate of 25 "
    "cubic meters per second, with an efficiency in excess of 92% (~92.23%). The turbine assembly is a five-jet "
    "configuration; the stream of each jet is 184.7 mm (7.2716535 inches) in diameter with an exit velocity of 191.5 "
    "meters/second (628.28 ft/s). The kinetic energy of each of the 5 streams i.e. 1 from each jet) is approximately "
    "92.16 MW (Q = 5 cubic meters per second, v = 191.5 m/s, H = 1869 m).",
)
_GENERATOR = Source(
    cite="W. Howald, on the generators for Bieudron, ABB Review 2/1998, 48–50, Table 2",
    url="https://library.e.abb.com/public/cb5623640cdeec6ac1256ec2004dc266/48-50.pdf",
    quote="Rated speed 428.6 rev/min   Runaway speed 800 rev/min … Drive Pelton turbine",
)
_FRICTION = Source(
    cite="NPTEL, “Fluid Machinery”, lecture 27",
    url=f"{_NPTEL}/7_4.html",
    quote="Moreover, as the losses due to bearing friction and windage increase rapidly with speed, the overall "
    "efficiency reaches it peak when the ratio is slightly less than the theoretical value of 0.5. The value usually "
    "obtained in practice is about 0.46.",
)

#: The width of a round jet that brings the source's 5 m³/s at the head's speed, mm: 182.3.
_FIVE_M3_MM = 1000 * math.sqrt(4 * 5.0 / (math.pi * math.sqrt(2 * 9.80665 * 1869.0)))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's jet on usual buckets, half as fast, and what the case changes."""
    out: dict[str, float | str] = {
        "speed_pct": 50.0,
        "turn_deg": 165.0,
        "kept_pct": 100.0,
        "head_m": 1869.0,
        "jet_mm": 184.7,
    }
    out.update(values)
    return out


def _of(pick: Callable[[engine.WheelFigures], float | None], **values: float) -> Callable[[], float]:
    """One of the page's numbers at a case's setting."""

    def measured() -> float:
        got = pick(engine.figures(engine.Wheel(**{k: float(v) for k, v in _setting(**values).items()})))
        assert got is not None
        return got

    return measured


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="",
        # 4 · 0.25 · 0.75: three quarters caught, the water sent back half as fast as it came.
        expected=lambda: 4 * 0.25 * (1 - 0.25),
        measured=_of(lambda f: f.caught, speed_pct=25.0, turn_deg=180.0),
        tolerance=1e-9,
        sources=(_EFFICIENCY, _FINAL),
        setting=_setting(speed_pct=25.0, turn_deg=180.0),
    ),
    Case(
        key="usual",
        unit="",
        # P = M·(VJ − VB)·(1 − K·cos β)·VB over the jet's M·VJ²/2, with VB = VJ/2 and K = 1: 0.98296.
        expected=lambda: 0.5 * (1 - math.cos(math.radians(165.0))) * 0.5 / 0.5,
        measured=_of(lambda f: f.caught),
        tolerance=1e-9,
        sources=(_LAB, _ANGLE),
        setting=_setting(),
    ),
    Case(
        key="jet",
        unit="m/s",
        # The source's own figure; √(2 · 9.80665 · 1869) = 191.46.
        expected=lambda: 191.5,
        measured=_of(lambda f: f.jet_m_s),
        tolerance=1e-3,
        sources=(_PLANT, _SPEED),
        setting=_setting(),
    ),
    Case(
        key="brings",
        unit="W",
        # The source's own figure for 5 m³/s; 1000 · 5 · 191.46²/2 is 91.64 MW, 0.6 % less.
        expected=lambda: 92.16e6,
        measured=_of(lambda f: f.jet_w, jet_mm=_FIVE_M3_MM),
        tolerance=0.01,
        sources=(_PLANT,),
        setting=_setting(jet_mm=_FIVE_M3_MM),
    ),
    Case(
        key="free",
        unit="",
        # 800/428.6 = 1.87; without air and bearings the wheel would run up to the jet's speed, 1/0.46 = 2.17 times.
        expected=lambda: 800 / 428.6,
        measured=_of(lambda f: f.free_ratio, speed_pct=engine.PRACTICE_PCT),
        tolerance=0.17,
        sources=(_GENERATOR, _FRICTION),
        setting=_setting(speed_pct=engine.PRACTICE_PCT),
    ),
    Case(
        key="board",
        unit="",
        # Seen from the ground the water goes on with the board, 1/2, and to the side, 1/2: w² = 1/4 + 1/4 is kept.
        expected=lambda: 1 - (0.5**2 + 0.5**2),
        measured=_of(lambda f: f.caught, turn_deg=90.0),
        tolerance=1e-9,
        sources=(_LAB,),
        setting=_setting(turn_deg=90.0),
        derived=True,
    ),
)
