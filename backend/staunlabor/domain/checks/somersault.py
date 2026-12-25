"""The tucked somersault, checked: the body put together from its pieces against the published moments of inertia of
the whole body, stretched, piked and tucked; the flight from ten metres against the time divers have; how fast a piked
diver turns against a dive measured on film; and the work of folding (derived, from the published moments of inertia).

The task's references were written from memory: Wikipedia's "Diving (sport)", "Moment of inertia" and "Somersault" give
the principle and no number. Read instead: Heck et al., "Splashing physics of springboard diving" with its long
write-up, Tong and Dullin at the arXiv, and C. Frohlich's "The Physics of Somersaulting and Twisting".

The paper's moments of inertia are of the same average athlete as the engine's pieces, but computed by its authors from
solid shapes; here they come out of masses, lengths and postures put together anew, so they agree to some 2 %, not to
the last digit. The expected values are the sources' own; what is measured is the engine's :func:`figures`.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import somersault_tuck as engine

_URL_HECK = "https://doi.org/10.1088/1361-6552/ad9fcb"
_CITE_HECK = (
    "A. Heck, S. van Baarsen, J. W. Heinzel, A. Mooldijk, N. van Veen, “Splashing physics of springboard diving”, "
    "Physics Education 60, 025004 (2025)"
)
_TABLE = (
    "Estimated moments of inertia (kg · m²) of the whole body about the transverse axis through the centre of gravity "
    "in the five postures shown in figure 12 for the two athletes and the ‘average athlete’ of Miller and Morrison [30]."
)


def _row(row: str) -> Source:
    return Source(cite=f"{_CITE_HECK}, table 3", url=_URL_HECK, quote=f"{_TABLE} … {row}")


_FROHLICH = Source(
    cite="C. Frohlich, “The Physics of Somersaulting and Twisting”, Scientific American 242 (1980), p. 156",
    url="https://www.physics.utoronto.ca/~phy189h1/Physics%20of%20Somersaults%20and%20Twists.pdf",
    quote="As he tucks up, his angular momentum remains constant in magnitude and direction, but his angular velocity "
    "increases by a factor of about four because the moment of inertia about his somersaulting axis decreases by a "
    "factor of about four.",
)
_MOMENTUM = Source(
    cite=f"{_CITE_HECK}, §5.5",
    url=_URL_HECK,
    quote="When the athlete is in the piked posture, both graphs can be approximated by a horizontal regression curve "
    "with a constant value of 75 kg · m² s⁻¹.",
)
_SPEED = Source(
    cite=f"{_CITE_HECK}, §5.2",
    url=_URL_HECK,
    quote="Initially, the lower extremities rotate slower than other segments but soon catch up, with all segments "
    "reaching and fluctuating around a constant angular speed of 673 °/s.",
)
_LOOSE = Source(
    cite=f"{_CITE_HECK}, §5.4",
    url=_URL_HECK,
    quote="The graphs illustrate how the athlete reduces inertia in the piked posture, allowing faster rotation: in "
    "kg · m², from 18.2 at take-off to 6.8 in the piked posture, to 21.4 in the layout with arms overhead.",
)
_FLIGHT = Source(
    cite="W. Tong, H. R. Dullin, “A New Twisting Somersault – 513XD”, arXiv:1612.06455",
    url="https://arxiv.org/abs/1612.06455",
    quote="The airborne time T513XD = 1.8 is slightly longer than the typical 1.5-1.6 second flight time from the 10m "
    "platform",
)
_CONSERVED = Source(
    cite="Wikipedia, “Diving (sport)”, §Control of rotation",
    url="https://en.wikipedia.org/wiki/Diving_(sport)#Control_of_rotation",
    quote="The magnitude of angular momentum remains constant throughout the dive, but since angular momentum = "
    "rotational velocity × moment of inertia, and the moment of inertia is larger when the body has an increased "
    "radius, the speed of rotation may be increased by moving the body into a compact shape, and reduced by opening "
    "out into a straight position.",
)
_ENERGY = Source(
    cite="Wikipedia, “Rotational energy”",
    url="https://en.wikipedia.org/wiki/Rotational_energy",
    quote="E_rotational = Iω²/2 where ω is the angular velocity, I is the moment of inertia around the axis of rotation, "
    "E is the kinetic energy",
)

#: The average athlete's moments of inertia, kg·m²: stretched with the arms overhead, piked, tucked.
_STRAIGHT, _PIKED, _TUCKED = 18.9, 5.8, 4.1
#: The angular momentum on film, kg·m²/s, and the turning in the pike, degrees a second.
_L = 75.0
_FILMED_DEG_S = 673.0


def _shown(posture: str) -> engine.SomersaultFigures:
    return engine.figures(engine.Diver(posture=posture))


def _setting(posture: str) -> dict[str, float | str]:
    """The page's dive in another posture."""
    return {"posture": posture, "momentum": _L, "height_m": 10.0, "open_s": engine.Diver().open_s}


CASES: tuple[Case, ...] = (
    Case(
        key="tucked",
        unit="kg·m²",
        expected=lambda: _TUCKED,
        measured=lambda: _shown("tuck").folded_kg_m2,
        # The same athlete put together from pieces instead of solid shapes, the source rounded to 0.1.
        tolerance=0.03,
        sources=(_row("Tucked (e) 3.4 4.1 4.1"), _FROHLICH),
        setting=_setting("tuck"),
    ),
    Case(
        key="piked",
        unit="kg·m²",
        expected=lambda: _PIKED,
        measured=lambda: _shown("pike").folded_kg_m2,
        tolerance=0.03,
        sources=(_row("Piked (d) 4.3 5.9 5.8"),),
        setting=_setting("pike"),
    ),
    Case(
        key="stretched",
        unit="kg·m²",
        expected=lambda: _STRAIGHT,
        measured=lambda: _shown("straight").straight_kg_m2,
        tolerance=0.03,
        sources=(_row("Layout (c) 14.3 18.5 18.9"),),
        setting=_setting("straight"),
    ),
    Case(
        key="flight",
        unit="s",
        # The middle of the source's 1.5 to 1.6 s; the tolerance reaches to both ends.
        expected=lambda: 1.55,
        measured=lambda: _shown("tuck").flight_s,
        tolerance=0.05 / 1.55,
        sources=(_FLIGHT,),
        setting=_setting("tuck"),
    ),
    Case(
        key="filmed",
        unit="1/s",
        # 673 °/s on film. That diver's pike was looser, 6.8 kg·m² against the page's 5.7: it turned more slowly.
        expected=lambda: _FILMED_DEG_S / 360,
        measured=lambda: _shown("pike").folded_per_s,
        tolerance=0.15,
        sources=(_SPEED, _MOMENTUM, _LOOSE),
        setting=_setting("pike"),
    ),
    Case(
        key="work",
        unit="J",
        # 75²/2 · (1/4.1 − 1/18.9) = 537 J; the page's own moments of inertia, 2 % off either way, give 521 J.
        expected=lambda: _L**2 / 2 * (1 / _TUCKED - 1 / _STRAIGHT),
        measured=lambda: _shown("tuck").work_j,
        tolerance=0.05,
        sources=(_CONSERVED, _ENERGY, _row("Layout (c) 14.3 18.5 18.9 … Tucked (e) 3.4 4.1 4.1")),
        derived=True,
        setting=_setting("tuck"),
    ),
)
