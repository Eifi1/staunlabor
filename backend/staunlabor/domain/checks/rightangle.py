"""Always at a right angle, checked: the right angle of equal balls and what the
pushed one keeps, against D. G. Alciatore's technical proof; a struck body twice
as heavy, against the deflection Wikipedia gives after Landau and Lifshitz; an
alpha particle's deflection by hydrogen and by oxygen, against the angles P. M. S.
Blackett measured in his cloud chamber; and equal pucks that lose speed at the
hit, against the law of restitution (derived).

Read on 2026-12-25. Blackett's 1923 paper (Proc. R. Soc. A 103, 62) stands behind
the publisher's wall and was not read; its angles are in his Nobel lecture. The
two measured cases take the nucleus' angle from his table and compare the
deflection, so what differs is his measurement, not the formula.

The page draws the browser port (``simulate/rightangle.ts``), held to this engine;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import oblique_collision as engine

_CITE_TP = "D. G. Alciatore, The Illustrated Principles of Pool and Billiards, technical proof 3.1, “90° rule”"
_URL_TP = "https://billiards.colostate.edu/technical_proofs/TP_3-1.pdf"
_CITE_BLACKETT = "P. M. S. Blackett, “Cloud Chamber Researches in Nuclear Physics and Cosmic Radiation”, Nobel Lecture"
_URL_BLACKETT = "https://nobelprize.org/uploads/2018/06/blackett-lecture.pdf"
_URL_ELASTIC = "https://en.wikipedia.org/wiki/Elastic_collision"

_RIGHT = Source(
    cite=f"{_CITE_TP} (revised 9/22/20)",
    url=_URL_TP,
    quote="Taking the vector dot product of Equation 3 with itself gives: v1² = v'1² + 2·v'1·v'2·cos(θ) + v'2² […] "
    "Subtracting Equation 4 from Equation 5 gives: 2·v'1·v'2·cos(θ) = 0 This can be true only if: θ = 90 deg or if "
    "v'1 = 0 for a head-on stop shot",
)
_KEEPS = Source(
    cite=f"{_CITE_TP} (revised 9/22/20)",
    url=_URL_TP,
    quote="v'1t = v1t = v1·sin(ϕ) the t component of ball 1's velocity remains constant […] v'1n = 0 ball 1 loses all "
    "of its speed in the n direction",
)
_ANGLES = Source(
    cite="Wikipedia, “Elastic collision”, §Two-dimensional, after Landau and Lifshitz, Mechanics (1976), p. 46",
    url=_URL_ELASTIC,
    quote="Assuming that the second particle is at rest before the collision, the angles of deflection of the two "
    "particles, θ₁ and θ₂, are related to the angle of deflection θ in the system of the center of mass by "
    "tan θ₁ = m₂ sin θ/(m₁ + m₂ cos θ), θ₂ = (π − θ)/2.",
)
_TANGENT = Source(
    cite="Wikipedia, “Elastic collision”, §Two-dimensional",
    url=_URL_ELASTIC,
    quote="Since the collision only imparts force along the line of collision, the velocities that are tangent to the "
    "point of collision do not change.",
)
_TABLE = Source(
    cite=f"{_CITE_BLACKETT} (1948), p. 98",
    url=_URL_BLACKETT,
    quote="If M and m are the masses of the alpha particle and nucleus, φ and θ the angle of deflection of the alpha "
    "particle and the angle of projection of the nucleus, then the assumption that energy and momentum are conserved "
    "during the collision leads to the relation M/m = sin (2θ + φ)/sin φ […] Oxygen 76°6' 45°12' 16.72 16.00 Hydrogen "
    "9°21' 65°39' 1.024 1.008 Helium 45°49' 43°56' 4.032 4.00",
)
_KNOWN = Source(
    cite=f"{_CITE_BLACKETT} (1948), p. 100",
    url=_URL_BLACKETT,
    quote="The mean value of the mass ratio as calculated from the measured angles was 0.2531 ± 0.011, which differs "
    "from the known ratio 0.2517 by only a little more than the probable error.",
)
_RESTITUTION = Source(
    cite="Wikipedia, “Coefficient of restitution”",
    url="https://en.wikipedia.org/wiki/Coefficient_of_restitution",
    quote="v_a = (m_a u_a + m_b u_b + m_b e(u_b − u_a))/(m_a + m_b)",
)

#: Blackett's angles for the nucleus, as offsets.
_HYDROGEN = math.sin(math.radians(65 + 39 / 60))
_OXYGEN = math.sin(math.radians(45 + 12 / 60))


def _between(hit: engine.Hit) -> float:
    return engine.figures(hit).between_deg or 0.0


def _pushed(hit: engine.Hit) -> float:
    return engine.figures(hit).pushed_deg or 0.0


def _twice_as_heavy() -> float:
    """``θ₂ = 30°``, so ``θ = 120°``; ``m₁ = 1``, ``m₂ = 2``."""
    theta = math.pi - 2 * math.asin(0.5)
    return math.degrees(math.atan2(2 * math.sin(theta), 1 + 2 * math.cos(theta)))


def _with_loss() -> float:
    """Along the centres ``(1 − e)/2`` of the speed is left, across them all of it; the struck puck goes along them."""
    turn = math.radians(30)
    return math.degrees(math.atan2(math.sin(turn), (1 - 0.9) / 2 * math.cos(turn)))


def _setting(**changes: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {"offset": 0.5, "ratio": 1.0, "restitution": 1.0, "speed_m_s": 0.5}
    return out | changes


CASES: tuple[Case, ...] = (
    Case(
        key="right",
        unit="°",
        expected=lambda: 90.0,
        measured=lambda: _between(engine.Hit(offset=0.3)),
        tolerance=1e-9,
        sources=(_RIGHT,),
        setting=_setting(offset=0.3),
    ),
    Case(
        key="keeps",
        unit="m/s",
        # sin φ is the offset: 0.5 m/s · 0.8.
        expected=lambda: 0.5 * 0.8,
        measured=lambda: engine.figures(engine.Hit(offset=0.8)).pushed_m_s,
        tolerance=1e-9,
        sources=(_KEEPS,),
        setting=_setting(offset=0.8),
    ),
    Case(
        key="heavy",
        unit="°",
        expected=_twice_as_heavy,
        measured=lambda: _pushed(engine.Hit(ratio=2.0)),
        tolerance=1e-9,
        sources=(_ANGLES,),
        setting=_setting(ratio=2.0),
    ),
    Case(
        key="hydrogen",
        unit="°",
        expected=lambda: 9 + 21 / 60,
        measured=lambda: _pushed(engine.Hit(offset=_HYDROGEN, ratio=0.2517)),
        # A measurement: the page's 9.21° is 0.14° off, 8 minutes of arc.
        tolerance=0.02,
        sources=(_TABLE, _KNOWN),
        setting=_setting(offset=_HYDROGEN, ratio=0.2517),
    ),
    Case(
        key="oxygen",
        unit="°",
        expected=lambda: 76 + 6 / 60,
        measured=lambda: _pushed(engine.Hit(offset=_OXYGEN, ratio=4.0)),
        # A measurement: the page's 75.6° is half a degree off.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=_setting(offset=_OXYGEN, ratio=4.0),
    ),
    Case(
        key="loss",
        unit="°",
        expected=_with_loss,
        measured=lambda: _between(engine.Hit(restitution=0.9)),
        tolerance=1e-9,
        sources=(_RESTITUTION, _TANGENT),
        setting=_setting(restitution=0.9),
        derived=True,
    ),
)
