"""The hailstone and the dent, checked: the speed and the energy of two of the building insurers' balls of ice and the speed the
federal risk analysis names; the dent of a stone Shi and others work out by hand; sixteen times the energy at twice the width,
and the fall it takes to get up to speed (both derived).

The dent's case calls the engine's function at the authors' own speed, 50 m/s: a stone of that width falls more slowly, so no
setting of the page gives it. "Set it up" shows the stone at falling speed, and the case's words say so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hail_impact as engine

_VKF = "https://cms.vkg.ch/media/g4yhbbas/hagel_d.pdf"
_VKF_CITE = (
    "M. Stucki and T. Egli, “Elementarschutzregister Hagel. Synthesebericht”, Präventionsstiftung der kantonalen "
    "Gebäudeversicherungen, Bern 2007"
)

_SPEED = Source(
    cite=f"{_VKF_CITE}, §7.1",
    url=_VKF,
    quote="Die Geschwindigkeit beim Auftreffen eines Hagelkorns einer bestimmten Grösse auf die Erdoberfläche wird nach folgender "
    "Formel berechnet: vA = √(4·ρEis·dH·g / (3·ρLuft·cw)). ρEis: Eisdichte 870 [kg/m³], ρLuft: Luftdichte 1.2 [kg/m³], cw: "
    "Luftwiderstandsbeiwert 0.50 [–]",
)
_MASS = Source(
    cite=f"{_VKF_CITE}, §7.1",
    url=_VKF,
    quote="Die Masse kann somit mit der Dichte und dem Volumen der Kugel mit dem entsprechenden Durchmesser berechnet werden.",
)
_ENERGY = Source(
    cite=f"{_VKF_CITE}, §6.2.3",
    url=_VKF,
    quote="Diese lässt sich nach der Formel Ekin = mv²/2 mit der Masse der Kugel (m) und der Geschwindigkeit (v) berechnen",
)
_TABLE = Source(
    cite=f"{_VKF_CITE}, table 7.1 (diameter, mass, speed, energy)",
    url=_VKF,
    quote="HW 4: 40 mm, 29.2 g, 27.5 m/s, 11.1 J; HW 5: 50 mm, 56.9 g, 30.8 m/s, 27.0 J",
)
_BABS = Source(
    cite="Bundesamt für Bevölkerungsschutz, “Katastrophen und Notlagen Schweiz 2025. Gefährdungsdossier Hagelschlag”, Definition",
    url="https://www.babs.admin.ch/dam/de/sd-web/Y4z1yRyPEYdq/01-Hagelschlag-GD-de.pdf",
    quote="Zu Schäden an Autos, Glasscheiben und Zelten kommt es ab einem Durchmesser von etwa 2 cm, was Fallgeschwindigkeiten von "
    "etwa 70 km/h entspricht.",
)
_SHI = Source(
    cite="S. Shi, N. Lam, Y. Cui, G. Lu, E. Gad and L. Zhang, “Indentation modelling of aluminium cladding panels subjected to "
    "hailstone impact”, International Journal of Impact Engineering, §5",
    url="https://minerva-access.unimelb.edu.au/server/api/core/bitstreams/814a0de8-4fb5-4364-911c-dba8cc9f2d4c/content",
    quote="The considered impact scenario was a hailstone of 50.8 mm in diameter weighing 59.5 g, impacting an aluminium cladding "
    "panel with an incident velocity of 50 m/s. […] The model prediction of 0.57 mm is compared against the experimental "
    "measurement of 0.59 mm demonstrating good consistency.",
)
_FALL = Source(
    cite="Wikipedia, “Free fall”, §Uniform gravitational field with air resistance",
    url="https://en.wikipedia.org/wiki/Free_fall",
    quote="v(t) = v∞ tanh(gt/v∞), where the terminal speed is given by v∞ = √(2mg/(ρ C_D A)). The object’s speed versus time can be "
    "integrated over time to find the vertical position as a function of time: y = y0 + v∞²/g · ln cosh(gt/v∞).",
)


def _figures(stone_cm: float, other_cm: float) -> engine.HailFigures:
    return engine.figures(engine.Hail(stone_cm=stone_cm, other_cm=other_cm))


def _setting(stone_cm: float, other_cm: float) -> dict[str, float | str]:
    return {"stone_cm": stone_cm, "other_cm": other_cm, "drag": 0.5}


def _fall_m() -> float:
    """By the tanh and the ln cosh of the source, not by the square of the speed as the engine does."""
    speed = math.sqrt(4 * 870 * 0.06 * 9.81 / (3 * 1.2 * 0.5))
    return speed**2 / 9.81 * math.log(math.cosh(math.atanh(0.99)))


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        # Rounded to a tenth by the source; the page has 27.54.
        expected=lambda: 27.5,
        measured=lambda: _figures(4.0, 2.0).stone.speed_ms,
        tolerance=0.002,
        sources=(_SPEED, _TABLE),
        setting=_setting(4.0, 2.0),
    ),
    Case(
        key="energy",
        unit="J",
        # Rounded to a tenth by the source; the page has 26.999.
        expected=lambda: 27.0,
        measured=lambda: _figures(5.0, 2.5).stone.energy_j,
        tolerance=0.002,
        sources=(_TABLE, _ENERGY),
        setting=_setting(5.0, 2.5),
    ),
    Case(
        key="federal",
        unit="km/h",
        # "Etwa 70"; the page has 70.1.
        expected=lambda: 70.0,
        measured=lambda: 3.6 * _figures(2.0, 1.0).stone.speed_ms,
        tolerance=0.01,
        sources=(_BABS,),
        setting=_setting(2.0, 1.0),
    ),
    Case(
        key="dent",
        unit="mm",
        # 0.57 by the authors' own hand, 0.59 measured; the page's function has 0.569.
        expected=lambda: 0.57,
        measured=lambda: engine.dent_mm(0.0595 * 50.0**2 / 2, 50.0),
        tolerance=0.01,
        sources=(_SHI,),
        setting=_setting(5.0, 2.5),
    ),
    Case(
        key="sixteen",
        unit="",
        # The mass goes over d³, the square of the speed over d: 2³ · 2 = 16.
        expected=lambda: 2.0**3 * 2.0,
        measured=lambda: _figures(6.0, 3.0).times_energy,
        tolerance=1e-9,
        sources=(_SPEED, _MASS, _ENERGY),
        derived=True,
        setting=_setting(6.0, 3.0),
    ),
    Case(
        key="fall",
        unit="m",
        # 33.73²/9.81 · ln cosh(artanh 0.99) = 227.2 m.
        expected=_fall_m,
        measured=lambda: _figures(6.0, 3.0).stone.nearly_m,
        tolerance=1e-9,
        sources=(_FALL, _SPEED),
        derived=True,
        setting=_setting(6.0, 3.0),
    ),
)
