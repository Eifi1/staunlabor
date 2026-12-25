"""One stroke and it burns, checked: where a safety match lights by itself, from two sources; the heat its head gives off,
in two units; the hottest place of the page's stroke by the printed formula; its fast limit against the time heat takes to
bring a surface to ignition; how fast the strip lets a stroke be; and how little the stroke warms the whole head.

``oven`` holds two sources against one another, ``heat`` only the conversion of one source's two units; no source read has measured the temperature under a match being
struck, so nothing here tests that. Expected values are the sources' figures, or their formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import match_ignition as engine

_PATENT = Source(
    cite="US patent 4,832,766, “Method of controlling chemical reactivity and products produced by such method” (1989)",
    url="https://patents.google.com/patent/US4832766A/en",
    quote="a lower temperature is required for causing pyrotechnic ignition of the match head composition than is required "
    "for purely thermal ignition. As far as sesqui matches and safety matches are concerned, thermal ignition occurs at "
    "about 170° C. and about 200° C., respectively.",
)
_W_CITE, _W_URL = "Wikipedia (de), “Streichholz”", "https://de.wikipedia.org/wiki/Streichholz"
_OVEN = Source(
    cite=_W_CITE,
    url=_W_URL,
    quote="Im Ofen erwärmt, zünden Sicherheitsstreichhölzer spontan bei 180–200 °C, Überall-Zündhölzer bei etwa 120 °C.",
)
_HEAT = Source(
    cite=_W_CITE,
    url=_W_URL,
    quote="Der verbrennende Zündkopf liefert eine Energie von ca. 58 Joule (14 cal), die ausreicht, das Paraffin des "
    "Schaftes zu entzünden.",
)
_MASS = Source(
    cite=_W_CITE,
    url=_W_URL,
    quote="Die Masse eines einzelnen Zündkopfes liegt zwischen 0,01 g und 0,02 g.",
)
_FLASH = Source(
    cite="M. H. Müser, B. N. J. Persson, “On the flash temperature in sliding contacts”, arXiv:2603.29547 (2026), eq. 18",
    url="https://arxiv.org/abs/2603.29547",
    quote="Greenwood have presented an interpolation formula: ∆T ≈ (σf v α rc/κ) · 1/[1 + (α/β)² π rc v/8D]^1/2. When "
    "α = β = 1 this equation interpolates between the known maximum flash temperature for low and high sliding velocities",
)
_IGNITION = Source(
    cite="Wikipedia, “Autoignition temperature”, on the time a material takes to ignite under a heat flux",
    url="https://en.wikipedia.org/wiki/Autoignition_temperature",
    quote="t_ig = (π/4) k ρ c [(T_ig − T_0)/q″]², where k = thermal conductivity, ρ = density, and c = specific heat "
    "capacity of the material of interest, T_0 is the initial temperature of the material (or the temperature of the bulk "
    "material).",
)

#: The page's assumed head by hand, not the engine's: friction, hardness, conductivity, heat capacity of a cubic metre.
_MU, _H, _K, _RHO_C = 0.5, 25e6, 0.5, 1.8e6
_FASTEST = engine.Stroke(force_n=5.0, speed_m_s=5.0, spots=1)


def _spot(force: float, spots: int) -> float:
    return math.sqrt(force / (math.pi * spots * _H))


def _rise(force: float, spots: int, speed: float) -> float:
    r = _spot(force, spots)
    return _MU * _H * speed * r / _K / math.sqrt(1 + math.pi * r * speed * _RHO_C / (8 * _K))


def _heated() -> float:
    """A place heated for as long as the spot takes to pass over it, ``2r/v``: the ignition time's formula turned round."""
    seconds = 2 * _spot(5.0, 1) / 5.0
    return _MU * _H * 5.0 * math.sqrt(4 * seconds / (math.pi * _K * _RHO_C))


def _halved() -> float:
    """The speed at which the page's stroke rises by 80 K, by halving."""
    low, high = 0.0, 5.0
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (middle, high) if _rise(1.0, 10, middle) < 80 else (low, middle)
    return high


def _setting(stroke: engine.Stroke) -> dict[str, float | str]:
    return dict(asdict(stroke))


_PAGE = engine.Stroke()

CASES: tuple[Case, ...] = (
    Case(
        key="oven",
        unit="°C",
        expected=lambda: 200.0,
        measured=lambda: engine.figures(engine.Stroke(pair="sandpaper")).needed_c,
        # The patent's "about 200" against the lower end of 180 to 200, which the page takes.
        tolerance=0.11,
        sources=(_PATENT, _OVEN),
        setting=_setting(engine.Stroke(pair="sandpaper")),
    ),
    Case(
        key="heat",
        unit="J",
        expected=lambda: 14 * 4.184,
        measured=lambda: engine.figures(_PAGE).more * engine.figures(_PAGE).work_mj / 1000,
        # Two digits of calories; both numbers stand in one sentence, so this holds the conversion alone.
        tolerance=0.04,
        sources=(_HEAT,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="flash",
        unit="K",
        expected=lambda: _rise(1.0, 10, 1.0),
        measured=lambda: engine.figures(_PAGE).rise_k,
        tolerance=1e-9,
        sources=(_FLASH,),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="heating",
        unit="K",
        expected=_heated,
        measured=lambda: engine.figures(_FASTEST).rise_k,
        # The interpolation still has a trace of the slow end at 5 m/s.
        tolerance=1e-3,
        sources=(_IGNITION, _FLASH),
        setting=_setting(_FASTEST),
        derived=True,
    ),
    Case(
        key="quick",
        unit="m/s",
        expected=_halved,
        measured=lambda: engine.figures(_PAGE).needed_m_s,
        tolerance=1e-9,
        sources=(_FLASH, _PATENT),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="warm",
        unit="K",
        expected=lambda: _MU * 1.0 * 0.03 / (15e-6 * 1000),
        measured=lambda: engine.figures(_PAGE).warm_k,
        tolerance=1e-9,
        sources=(_MASS,),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
