"""Heavier than on Earth, checked: the rotor's pull against Wikipedia's rule of thumb; a lone red cell's speed, how much a crowd slows
it, and how much faster a clump sinks, against Zhbanov and Yang (2015); that no cell is lost while they pile up, and that only the
pull times the time counts (both derived).

Two of the paper's numbers are worth a remark. Its "40 times" is rounded (41.0 with its own exponent, 4.65), and its table 5 was
worked out with 4.5, not with the 4.65 of its text: so the crowd is held to the sentence, not to the table. And its ratio of 6.1 is
measured over calculated speed, from which it infers "about 15 cells"; the check goes the other way.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lab_centrifuge as engine

_PULL = Source(
    cite="Wikipedia, “Centrifuge”, section “Mathematical description” (read 2026-12-26)",
    url="https://en.wikipedia.org/wiki/Centrifuge",
    quote="During circular motion the acceleration is the product of the radius and the square of the angular velocity ω, and the "
    "acceleration relative to “g” is traditionally named “relative centrifugal force” (RCF). … RCF = 1.118(2) × 10⁻⁶ r_mm N_RPM²",
)
_CITE = (
    "A. Zhbanov, S. Yang, “Effects of Aggregation on Blood Sedimentation and Conductivity”, PLoS ONE 10 (2015) e0129337"
)
_URL = "https://doi.org/10.1371/journal.pone.0129337"
_CELL = Source(
    cite=f"{_CITE}, table 5 and the text before it",
    url=_URL,
    quote="the density of erythrocytes ρp = 1.095 g cm⁻³ … the mean volume of erythrocyte V_ERY = 90 μm³. A sphere with an equivalent "
    "volume to an erythrocyte has a radius R = 2.78 μm. … ~0% (single erythrocyte) 0.377 0.459",
)
_CROWD = Source(
    cite=f"{_CITE}, equation (19)",
    url=_URL,
    quote="The empirical value for the exponent n for low Reynolds number (Re < 0.2) is n = 4.65, and this is the value that we used "
    "in the present study. … according to Eq 19, the settling velocity for HCT = 55% is 40 times smaller than the terminal "
    "velocity of a solitary particle.",
)
_CLUMP = Source(
    cite=f"{_CITE}, after equation (21)",
    url=_URL,
    quote="the ratio w_max/w_sx = 6.1 = R_AGG²/R² (where R_AGG is the equivalent radius of aggregated cells) we were able to determine "
    "that R_AGG³/R³ ≈ 15. … This indicates that the smallest aggregate was composed of about 15 cells",
)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"rpm": 3000.0, "radius_cm": 14.0, "haematocrit_pct": 45.0, "cells": 15.0, "minutes": 10.0, **values}


def _shown(**values: float) -> engine.CentrifugeFigures:
    return engine.figures(engine.Setup(**values))


def _piled_mm() -> float:
    """All the cells after 10 minutes, gathered up from the bottom to the plasma's edge."""
    path = engine.pace_mm_s(15.0, _shown().pull) * 600
    steps = 4000
    thick = engine.edge_mm(path, 45.0) / steps
    return sum(engine.share_at((k + 0.5) * thick, path, 45.0) for k in range(steps)) * thick


CASES: tuple[Case, ...] = (
    Case(
        key="rcf",
        unit="g",
        # 1.118·10⁻⁶·140·3000² = 1408.7.
        expected=lambda: 1.118e-6 * 140 * 3000**2,
        measured=lambda: _shown().rcf,
        tolerance=0.001,
        sources=(_PULL,),
        setting=_setting(),
    ),
    Case(
        key="lone",
        unit="µm/s",
        expected=lambda: 0.459,
        measured=lambda: _shown(rpm=0.0, cells=1.0).alone_um_s,
        # Three digits are printed.
        tolerance=0.002,
        sources=(_CELL,),
        setting=_setting(rpm=0.0, cells=1.0),
    ),
    Case(
        key="crowd",
        unit="",
        expected=lambda: 40.0,
        measured=lambda: _shown(haematocrit_pct=55.0).alone_um_s / _shown(haematocrit_pct=55.0).crowd_um_s,
        # The source rounds 0.45^−4.65 = 41.0 to 40.
        tolerance=0.03,
        sources=(_CROWD,),
        setting=_setting(haematocrit_pct=55.0),
    ),
    Case(
        key="clump",
        unit="",
        expected=lambda: 6.1,
        measured=lambda: _shown().alone_um_s / _shown(cells=1.0).alone_um_s,
        # 15^(2/3) = 6.08; the source gives two digits.
        tolerance=0.01,
        sources=(_CLUMP,),
        setting=_setting(),
    ),
    Case(
        key="volume",
        unit="mm",
        # 0.45·80 mm = 36 mm.
        expected=lambda: 0.45 * 80,
        measured=_piled_mm,
        # The sum over 4000 slices, whose lowest ones rise steeply to a share of 1.
        tolerance=1e-4,
        sources=(_CROWD,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="minutes",
        unit="d",
        # 10 min · √(1 + 1409²) = 9.785 days.
        expected=lambda: 600 * math.hypot(1.0, (100 * math.pi) ** 2 * 0.14 / 9.80665) / 86400,
        measured=lambda: 600 * _shown().rack_half_s / _shown().half_s / 86400,
        tolerance=1e-9,
        sources=(_PULL, _CELL),
        derived=True,
        setting=_setting(),
    ),
)
