"""The whip, checked: the tip at twice the speed of sound as the loop reaches it, against what Goriely and McMillen report
of a photographed crack; how many times an even and a tapering rod outdo their start, against their calculation of the
elastic rod; and three derived: twice the speed with a quarter of an even cord left (Bragg's argument), a thinning cord's
moving mass summed piece by piece, and the time the loop takes along an even cord.

The two comparisons with the elastic rod have wide tolerances and say so: the paper gives a range and an "up to", its rod's
cross-section, not its thickness, falls evenly, and the model's end of the run was chosen to land near these two. They show
that the model is not far off there, not how accurate it is.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import whip_crack as engine

_CITE = "A. Goriely, T. McMillen, “Shape of a Cracking Whip”, Physical Review Letters 88, 244301 (2002)"
_URL = "https://doi.org/10.1103/PhysRevLett.88.244301"

_MACH = Source(
    cite=f"{_CITE}, caption of figure 1 (after Krehl, Engemann and Schwenkel, 1998)",
    url=_URL,
    quote="The tip velocity at the time of the crack was Mach 2.",
)
_LOOP = Source(
    cite=f"{_CITE}, p. 2",
    url=_URL,
    quote="the shock wave is emitted by the loop rather than by the tip of the whip. When the loop reaches supersonic "
    "velocity and cracks in the air, the tip of the whip has twice the velocity of the loop.",
)
_SOUND = Source(
    cite="Wikipedia, “Speed of sound”",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At 20 °C (68 °F), the speed of sound in air is about 343 m/s",
)
_EVEN = Source(
    cite=f"{_CITE}, p. 4",
    url=_URL,
    quote="For a nontapered rod, the typical effect of the free end is to accelerate the tip by a factor γ between 2 "
    "and 3 (see Fig. 5 at λ = 0).",
)
_TAPER = Source(
    cite=f"{_CITE}, p. 4",
    url=_URL,
    quote="The additional effect of tapering is to enhance γ up to 9 when the cross section tapers to λ = 1/20 of its "
    "initial area.",
)
_ENERGY = Source(
    cite=f"{_CITE}, p. 1",
    url=_URL,
    quote="when the whip is made to crack, it is given an initial velocity and the moving part of the whip gets "
    "localized in an increasingly smaller section of the whip close to the tip. If the energy is conserved, the "
    "velocity of this section must increase. … If the whip is tapered, this effect should be further enhanced as the "
    "mass of the moving part decreases even faster.",
)

_PAGE = engine.Whip()
_THROWN = engine.Whip(hand_m_s=15.0, pull_m_s=0.0)
_EVEN_CORD = engine.Whip(tip_share=1.0, hand_m_s=10.0, pull_m_s=0.0)
_ROD = engine.Whip(length_m=2.0, tip_share=1.0, hand_m_s=10.0, pull_m_s=0.0, loop_m=0.2)
#: A twentieth of the area is √(1/20) of the thickness.
_ROD_THIN = engine.Whip(length_m=2.0, tip_share=math.sqrt(1 / 20), hand_m_s=10.0, pull_m_s=0.0, loop_m=0.2)
_CRACK_M = engine.figures(_THROWN, _THROWN.loop_m).crack_m or _THROWN.loop_m


def _cone_share(left_m: float) -> float:
    """The mass in the last ``left_m`` of the page's cord, summed over thin slices of cross-section ``r²``."""
    slices = 20_000

    def summed(length: float) -> float:
        width = length / slices
        return sum((0.05 + 0.95 * (k + 0.5) * width / 3.0) ** 2 * width for k in range(slices))

    return summed(left_m) / summed(3.0)


def _even_seconds() -> float:
    """``t = (2L/v₀)·∫√y dy`` from ``y = h/L`` to 1, for 3 m, 10 m/s and a loop of 10 cm."""
    return 2 * 3.0 / 10.0 * (2 / 3) * (1 - (0.1 / 3.0) ** 1.5)


def _setting(whip: engine.Whip, left_m: float) -> dict[str, float | str]:
    return {
        "length_m": whip.length_m,
        "tip_share": whip.tip_share,
        "hand_m_s": whip.hand_m_s,
        "pull_m_s": whip.pull_m_s,
        "loop_m": whip.loop_m,
        "left_m": left_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="mach",
        unit="",
        # The loop at 343 m/s, the tip at 686: Mach 2.
        expected=lambda: 2.0,
        measured=lambda: engine.figures(_THROWN, _CRACK_M).tip_m_s / engine.SOUND_M_S,
        # The place is solved for in closed form: rounding only.
        tolerance=1e-9,
        sources=(_MACH, _LOOP, _SOUND),
        setting=_setting(_THROWN, _CRACK_M),
    ),
    Case(
        key="even_rod",
        unit="",
        # The middle of "between 2 and 3"; the model's √10 = 3.16.
        expected=lambda: 2.5,
        measured=lambda: engine.figures(_ROD, _ROD.loop_m).gain,
        # From the middle to an end of the range is a fifth; the model lies a little above it.
        tolerance=0.3,
        sources=(_EVEN,),
        setting=_setting(_ROD, _ROD.loop_m),
    ),
    Case(
        key="thin_rod",
        unit="",
        expected=lambda: 9.0,
        measured=lambda: engine.figures(_ROD_THIN, _ROD_THIN.loop_m).gain,
        # "Up to": the most of six runs, and a rod that thins by another law.
        tolerance=0.2,
        sources=(_TAPER,),
        setting=_setting(_ROD_THIN, _ROD_THIN.loop_m),
    ),
    Case(
        key="quarter",
        unit="m/s",
        # A quarter of the mass, the same energy: twice the speed.
        expected=lambda: 10.0 * math.sqrt(4.0),
        measured=lambda: engine.figures(_EVEN_CORD, 0.75).tip_m_s,
        tolerance=1e-9,
        sources=(_ENERGY,),
        derived=True,
        setting=_setting(_EVEN_CORD, 0.75),
    ),
    Case(
        key="cone",
        unit="",
        # The last half of the cord holds 14.5 % of its mass.
        expected=lambda: _cone_share(1.5),
        measured=lambda: engine.figures(_PAGE, 1.5).share,
        # Slices taken at their middle: 1e-9 off at most.
        tolerance=1e-8,
        sources=(_ENERGY,),
        derived=True,
        setting=_setting(_PAGE, 1.5),
    ),
    Case(
        key="clock",
        unit="s",
        expected=_even_seconds,
        measured=lambda: engine.clock(_EVEN_CORD)[-1],
        # Simpson's rule on 400 steps against the integral.
        tolerance=1e-6,
        sources=(_ENERGY, _LOOP),
        derived=True,
        setting=_setting(_EVEN_CORD, 0.1),
    ),
)
