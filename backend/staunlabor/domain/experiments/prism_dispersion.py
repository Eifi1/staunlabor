"""White is not a pure light (the page ``newtonprism``): a prism fans white light out, a second one gets no new colour out of a single one,
and a lens that brings all of them together again makes white.

**The glass.** How strongly glass slows light depends on the wavelength. The index is Schott's for its crown glass N-BK7, in Sellmeier's
three-term form (:func:`index`): 1.531 for the violet end at 400 nm, 1.513 for the red one at 700 nm.

**The prism.** Snell's law at both faces gives the angle a ray is turned by (:func:`turn_deg`); it is least where the ray runs through
evenly (:func:`least_deg`). Both prisms have 60° and stand so for green light of 550 nm, and they stand still. A more strongly turned ray meets
the second one, which bends the same way, a little more steeply; that is worked out, not neglected.

**The room.** A beam 2 mm wide, all its rays parallel, white as the sun (a glowing body at 5772 K, cut to 400 to 700 nm). Two metres behind the
first prism stands a board, across the green ray, two metres behind the second a wall, the same way. A slit in the board lets part of the fan
through; or a lens of 1 m stands in the board's place and shows the first prism's exit face on a paper two metres on, where all colours meet;
a stick before the lens can take some of them out. The places on the board come from the angles; what falls on the slit's edge goes through in
part, by the beam's width.

**The colours** are :mod:`colour`'s: the spectrum weighed by the standard observer, against the lamp's own white.

**Left out:** the sun's half degree of width, which blurs Newton's fan (his beam was the sun's, ours a lamp's); the light the faces reflect;
the lens's own colour fringes; the spreading of light behind a narrow slit; everything beyond 400 and 700 nm, of which the eye sees little.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import WAVELENGTHS_NM, lamp, on_screen, seen, tristimulus

#: N-BK7: Sellmeier's ``B`` and ``C``, µm² (Schott's catalogue of 2017, at refractiveindex.info).
SELLMEIER = ((1.03961212, 0.00600069867), (0.231792344, 0.0200179144), (1.01046945, 103.560653))
#: The angle between a prism's two faces, degrees.
APEX_DEG = 60.0
#: The green both prisms are set for, nm.
MIDDLE_NM = 550.0
#: From a prism to the board or the wall behind it, mm.
ROOM_MM = 2000.0
#: The beam's width, mm.
BEAM_MM = 2.0
#: The sun's temperature, K, which gives the white its colour.
SUN_K = 5772.0
#: The light there is, nm; and what the slit's middle can be set to.
LIGHT_NM = (400.0, 700.0)
#: The slit's or the stick's width, mm.
WIDTH_MM = (1.0, 40.0)
#: A white whose weakest channel on the screen falls below this is called tinted.
TINTED = 0.9
#: What stands behind the first prism: only the board; the board with a slit and a second prism; the lens; the lens and a stick before it.
ARRANGEMENTS = ("fan", "again", "joined", "without")


@dataclass(frozen=True)
class Setup:
    arrangement: str = "fan"
    #: The wavelength in the slit's or the stick's middle, nm.
    nm: float = 550.0
    width_mm: float = 2.0

    def __post_init__(self) -> None:
        if self.arrangement not in ARRANGEMENTS:
            raise ValueError(f"the arrangement must be one of {', '.join(ARRANGEMENTS)}")
        for name, value, (least, most) in (
            ("the wavelength, nm,", self.nm, LIGHT_NM),
            ("the width, mm,", self.width_mm, WIDTH_MM),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class PrismFigures:
    #: The glass's index for the chosen colour, and the angle the first prism turns it by, degrees.
    index: float
    turned_deg: float
    #: How much further violet is turned than red, degrees, and how long the fan is on the board, mm.
    spread_deg: float
    fan_mm: float
    #: What the slit lets through, or the stick takes out: from and to, nm.
    band_nm: tuple[float, float]
    #: The light in that band as a share of the whole's brightness, %.
    band_pct: float
    #: The length of what the last screen shows, mm.
    shown_mm: float
    #: The band's light, and all the other light, as the screen has them, 0 to 1, each as bright as it can.
    band_rgb: tuple[float, float, float]
    rest_rgb: tuple[float, float, float]
    #: Whether the rest is plainly no longer white.
    tinted: bool


def index(nm: float) -> float:
    """N-BK7's index at ``nm``."""
    um2 = (nm / 1000) ** 2
    return math.sqrt(1 + sum(b * um2 / (um2 - c) for b, c in SELLMEIER))


def least_deg(n: float, apex_deg: float) -> float:
    """The least angle a prism of index ``n`` turns light by, degrees."""
    half = math.radians(apex_deg / 2)
    return math.degrees(2 * (math.asin(n * math.sin(half)) - half))


def turn_deg(n: float, apex_deg: float, incidence_deg: float) -> float:
    """The angle a prism turns a ray by that meets its first face at ``incidence_deg``, degrees: Snell's law at both faces."""
    inside = math.asin(math.sin(math.radians(incidence_deg)) / n)
    leaves = math.asin(n * math.sin(math.radians(apex_deg) - inside))
    return incidence_deg + math.degrees(leaves) - apex_deg


#: How the middle green meets both prisms: evenly, degrees.
INCIDENCE_DEG = (least_deg(index(MIDDLE_NM), APEX_DEG) + APEX_DEG) / 2


def _further_deg(nm: float) -> float:
    """How much further the first prism turns ``nm`` than the middle green."""
    return turn_deg(index(nm), APEX_DEG, INCIDENCE_DEG) - turn_deg(index(MIDDLE_NM), APEX_DEG, INCIDENCE_DEG)


def board_mm(nm: float) -> float:
    """Where the beam of ``nm`` has its middle on the board: from the green's place, towards violet."""
    return ROOM_MM * math.tan(math.radians(_further_deg(nm)))


def carried_mm(nm: float) -> float:
    """How much further towards violet than on the board ``nm`` lands on the wall behind the second prism."""
    first = _further_deg(nm)
    second = turn_deg(index(nm), APEX_DEG, INCIDENCE_DEG - first) - turn_deg(index(MIDDLE_NM), APEX_DEG, INCIDENCE_DEG)
    return ROOM_MM * math.tan(math.radians(first + second))


def _at_board(mm: float) -> float:
    """The wavelength whose beam has its middle at ``mm`` on the board, or the end of the light, nm."""
    low, high = LIGHT_NM
    if mm >= board_mm(low):
        return low
    if mm <= board_mm(high):
        return high
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if board_mm(middle) > mm else (low, middle)
    return (low + high) / 2


def _shares(setup: Setup) -> list[float]:
    """The share of each of ``WAVELENGTHS_NM`` that falls into the slit, or on the stick."""
    middle, half = board_mm(setup.nm), setup.width_mm / 2
    out = []
    for nm in WAVELENGTHS_NM:
        at = board_mm(nm)
        inside = min(at + BEAM_MM / 2, middle + half) - max(at - BEAM_MM / 2, middle - half)
        out.append(max(0.0, inside) / BEAM_MM)
    return out


def _white() -> list[float]:
    """The beam's spectrum at ``WAVELENGTHS_NM``."""
    return [
        power if LIGHT_NM[0] <= nm <= LIGHT_NM[1] else 0.0
        for nm, power in zip(WAVELENGTHS_NM, lamp(SUN_K), strict=True)
    ]


def _bright(rgb: Sequence[float]) -> tuple[float, float, float]:
    """A light's colour, as bright as the screen has it."""
    top = max(rgb)
    return on_screen([c / top for c in rgb])


def figures(setup: Setup) -> PrismFigures:
    middle, half = board_mm(setup.nm), setup.width_mm / 2
    reach = half + BEAM_MM / 2
    short, long = _at_board(middle + reach), _at_board(middle - reach)
    # The beam's rays that just get through the slit, at its violet and its red edge, and where they land.
    upper = min(middle + half, board_mm(short) + BEAM_MM / 2) + carried_mm(short)
    lower = max(middle - half, board_mm(long) - BEAM_MM / 2) + carried_mm(long)
    violet, red = LIGHT_NM
    fan = board_mm(violet) - board_mm(red) + BEAM_MM
    white, shares = _white(), _shares(setup)
    caught = [power * share for power, share in zip(white, shares, strict=True)]
    rest = _bright(seen(white, [1 - share for share in shares]))
    return PrismFigures(
        index=index(setup.nm),
        turned_deg=turn_deg(index(setup.nm), APEX_DEG, INCIDENCE_DEG),
        spread_deg=_further_deg(violet) - _further_deg(red),
        fan_mm=fan,
        band_nm=(short, long),
        band_pct=100 * tristimulus(caught)[1] / tristimulus(white)[1],
        # The lens shows the prism's face as large as it is: the beam's width.
        shown_mm={"fan": fan, "again": upper - lower}.get(setup.arrangement, BEAM_MM),
        band_rgb=_bright(seen(white, shares)),
        rest_rgb=rest,
        tinted=min(rest) < TINTED,
    )
