"""Moiré: two sheets of fine lines, one turned a little on the other, show broad bands that race as it moves.

The exhibit is two clear sheets printed with fine black lines, a millimetre
apart, lying on each other on a light box. Turn the top one by a few degrees:
broad dark bands appear across the lines, many lines wide; turn it a little
further and they crowd together. Slide it by a hair and they run far.

**Why.** At each place the eye sees how the two sheets' lines lie on each
other. Count across each sheet's lines from its middle: ``u₁ = x/a₁`` across
the bottom sheet (its lines run up the page, ``a₁`` apart, one through its
middle), ``u₂ = ((x − x₀)·cos θ + (y − y₀)·sin θ)/a₂`` across the top one,
turned by ``θ`` counter-clockwise about its own middle ``(x₀, y₀)``. Where
``δ = u₁ − u₂`` is a whole number, lines lie on lines and the gaps let the
light through: a pale band. Where it is a half, each sheet's lines cover the
other's gaps: a dark band. ``δ`` grows by ``G = ∇δ = (1/a₁ − cos θ/a₂,
−sin θ/a₂)`` a metre, slowly when the sheets are nearly alike, so the bands lie
``D = 1/|G| = a₁a₂/√(a₁² + a₂² − 2a₁a₂·cos θ)`` apart, across ``G``: for the
same spacing ``a/(2·sin(θ/2))``, for parallel sheets ``a₁a₂/|a₁ − a₂|``, the
difference of ``1/a₁`` and ``1/a₂`` lines a metre, as two tuning forks beat
``|f₁ − f₂|`` times a second.

**Seen from afar.** Each sheet's lines are as wide as its gaps
(:data:`LINE_SHARE`). Averaged over a few lines, the light through both is the
share of a gap that lies over a gap, ``T = ½ − |δ − n|`` with ``n`` the whole
number nearest ``δ``: half the light box's light in a pale band, none in a
dark one.

**Slide it.** Moving the top sheet by ``s`` across its lines changes ``δ`` by
``s/a₂`` everywhere, so every band moves ``s·D/a₂`` across the bands: a whole
band for one line of the top sheet.

**What it leaves out.** The eye's averaging is taken as ideal, over a patch
some lines wide but smaller than a band. Where the bands are not much wider
than the lines, fewer than :data:`BROAD` of the coarser sheet's, there are no
broad bands to see, and the figures say so (``broad``). Moirés of higher order,
where every second or third line of one sheet meets a line of the other (at
spacings near 2:1 or 3:2), are not in ``δ``; the page keeps the spacings within
0.8 to 1.25 mm, where they are faint. Left out also: the gap between the sheets
(looking at a slant shifts one against the other), ink that is not quite black
and sheets not quite clear, and the screen's own grid of pixels, which the
drawing lies on.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Each sheet's lines are as wide as the gaps between them: ink on half the sheet.
LINE_SHARE = 0.5
#: Bands count as broad from this many line spacings of the coarser sheet.
BROAD = 3.0
#: Below this many bands a line, the sheets are taken as alike and parallel:
#: no bands at all (a float's hair from equal periods would put them 10¹²
#: lines apart).
NO_BANDS = 1e-12


@dataclass(frozen=True)
class Moire:
    #: The bottom sheet's lines, middle to middle; they run up the page.
    period_m: float = 1.0e-3
    #: The top sheet's.
    top_period_m: float = 1.0e-3
    #: The top sheet turned against the bottom one, counter-clockwise.
    angle_deg: float = 5.0
    #: The top sheet's middle, the point it turns about, from the bottom sheet's middle.
    x_m: float = 0.0
    y_m: float = 0.0

    def __post_init__(self) -> None:
        for period in (self.period_m, self.top_period_m):
            if not 0.1e-3 <= period <= 10e-3:
                raise ValueError("a sheet's lines are 0.1 to 10 mm apart")
        if not -90 <= self.angle_deg <= 90:
            raise ValueError("the top sheet is turned by at most a quarter turn either way")
        if not (abs(self.x_m) <= 1 and abs(self.y_m) <= 1):
            raise ValueError("the top sheet lies within a metre of the bottom one's middle")


def _turn(sheets: Moire) -> tuple[float, float]:
    rad = math.radians(sheets.angle_deg)
    return math.cos(rad), math.sin(rad)


def bottom_lines(sheets: Moire, x_m: float, y_m: float) -> float:
    """Lines of the bottom sheet from its middle to ``(x, y)``, counted across them: ``x/a₁``."""
    return x_m / sheets.period_m


def top_lines(sheets: Moire, x_m: float, y_m: float) -> float:
    """Lines of the top sheet from its middle to ``(x, y)``: ``((x − x₀)·cos θ + (y − y₀)·sin θ)/a₂``."""
    c, s = _turn(sheets)
    return ((x_m - sheets.x_m) * c + (y_m - sheets.y_m) * s) / sheets.top_period_m


def shift(sheets: Moire, x_m: float, y_m: float) -> float:
    """How far the two sheets' lines lie apart at ``(x, y)``, in lines: ``δ = u₁ − u₂``.
    Whole: lines on lines, a pale band; a half: lines on gaps, a dark band."""
    return bottom_lines(sheets, x_m, y_m) - top_lines(sheets, x_m, y_m)


def nearest(value: float) -> int:
    """The whole number nearest ``value``, a half taken up (the port's ``Math.floor(v + 0.5)``)."""
    return math.floor(value + 0.5)


def seen(sheets: Moire, x_m: float, y_m: float) -> float:
    """The light through both sheets at ``(x, y)`` seen from afar, as a share
    of the light box's: ``T = ½ − |δ − n|``, the share of a gap lying over a gap."""
    d = shift(sheets, x_m, y_m)
    return 0.5 - abs(d - nearest(d))


def _clear(lines: float) -> bool:
    return abs(lines - nearest(lines)) >= LINE_SHARE / 2


def light(sheets: Moire, x_m: float, y_m: float) -> float:
    """The light through both sheets at the point ``(x, y)`` itself: 1 where it
    falls through a gap of each, 0 where a line of either covers it. Each
    sheet's lines are centred on whole counts, :data:`LINE_SHARE` of a spacing wide."""
    both = _clear(bottom_lines(sheets, x_m, y_m)) and _clear(top_lines(sheets, x_m, y_m))
    return 1.0 if both else 0.0


def gradient(sheets: Moire) -> tuple[float, float]:
    """``G = ∇δ``, bands a metre, pointing the way ``δ`` grows: ``(1/a₁ − cos θ/a₂, −sin θ/a₂)``."""
    c, s = _turn(sheets)
    return 1 / sheets.period_m - c / sheets.top_period_m, -s / sheets.top_period_m


def _bands(sheets: Moire) -> float | None:
    """``|G|``, bands a metre, or None where the sheets are alike and parallel."""
    gx, gy = gradient(sheets)
    g = math.hypot(gx, gy)
    return None if g * max(sheets.period_m, sheets.top_period_m) < NO_BANDS else g


def spacing_m(sheets: Moire) -> float | None:
    """From one dark band to the next, across them: ``D = 1/|G|``. None where
    the sheets are alike and parallel: no bands."""
    g = _bands(sheets)
    return None if g is None else 1 / g


def dark_bands_m(sheets: Moire, reach_m: float) -> list[float]:
    """Where the dark bands lie within ``reach_m`` of the bottom sheet's middle,
    as distances along ``G`` (``δ = |G|·p + δ(0, 0)``, dark where it is a whole
    number and a half), the nearest side first."""
    g = _bands(sheets)
    if g is None:
        return []
    at_middle = shift(sheets, 0.0, 0.0)
    first = math.ceil(at_middle - 0.5 - reach_m * g)
    last = math.floor(at_middle - 0.5 + reach_m * g)
    return [(k + 0.5 - at_middle) / g for k in range(first, last + 1)]


@dataclass(frozen=True)
class MoireFigures:
    #: From one dark band to the next; None without bands.
    spacing_m: float | None
    #: The angle between the bands and the bottom sheet's lines, 0 to 90°.
    bands_deg: float | None
    #: How many times as far as the top sheet is slid across its lines the bands move: ``D/a₂``.
    speedup: float | None
    #: The spacing of the bands in line spacings of the coarser sheet.
    lines_per_band: float | None
    #: Whether the bands are at least :data:`BROAD` lines wide.
    broad: bool


def figures(sheets: Moire) -> MoireFigures:
    d = spacing_m(sheets)
    if d is None:
        return MoireFigures(spacing_m=None, bands_deg=None, speedup=None, lines_per_band=None, broad=False)
    gx = gradient(sheets)[0]
    # The bands run across G; the bottom sheet's lines run up the page, along y.
    across = min(1.0, abs(gx) * d)
    per_band = d / max(sheets.period_m, sheets.top_period_m)
    return MoireFigures(
        spacing_m=d,
        bands_deg=math.degrees(math.acos(across)),
        speedup=d / sheets.top_period_m,
        lines_per_band=per_band,
        broad=per_band >= BROAD,
    )
