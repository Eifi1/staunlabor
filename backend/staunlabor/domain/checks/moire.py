"""Moiré, checked: the bands of two sheets of lines, as the page's light seen
from afar has them, against the spacing of turned and of parallel patterns,
the general formula for lines of two spacings at an angle, the bands' speedup
when the top sheet slides, and the beat of two line counts.

What is measured is the light the page computes through its port
(``simulate/moire.ts``): :func:`seen`, searched along a cut across the bands for
its dark bands, never the engine's closed forms (``spacing_m``,
``dark_bands_m``, ``figures``). The cut's direction comes from the sources, so
a band turned the wrong way would come out wider than they say.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moire as engine

_ROTATED = Source(
    cite="Wikipedia, “Moiré pattern”, §Calculations, Rotated patterns",
    url="https://en.wikipedia.org/wiki/Moir%C3%A9_pattern",
    quote="Consider two patterns with the same step p, but the second pattern is rotated by an angle α. … we can see "
    "that the pale line makes an angle equal to α/2 with the perpendicular of each pattern's line. Additionally, the "
    "spacing between two pale lines is D, half of the long diagonal. … D = (p/2)/sin(α/2).",
)
_PARALLEL = Source(
    cite="Wikipedia, “Moiré pattern”, §Calculations, Moiré of parallel patterns, Geometrical approach",
    url="https://en.wikipedia.org/wiki/Moir%C3%A9_pattern",
    quote="The step of the first pattern is p, the step of the second is p + δp, with 0 < δp < p. … the distance "
    "between the middle of two dark zones, which is also the distance between two pale zones, is 2d = p²/δp + p",
)
_SPEEDUP = Source(
    cite="Wikipedia, “Line moiré”, §Speedup of movements with moiré",
    url="https://en.wikipedia.org/wiki/Line_moir%C3%A9",
    quote="When the revealing layer is shifted up perpendicularly to the layer lines by one full period (p_r) of its "
    "pattern, the superposition optical image must be the same as the initial one. It means that the moiré lines "
    "traverse a distance equal to the period of the superposition image p_m while the revealing layer traverses the "
    "distance equal to its period p_r. … v_m/v_r = p_b/(p_b − p_r). In case the period of the revealing layer is "
    "longer than the period of the base layer, the optical image moves in the opposite direction.",
)
_INCLINED = Source(
    cite="Wikipedia, “Line moiré”, §Superposition of layers with inclined lines, Deducing other known formulas",
    url="https://en.wikipedia.org/wiki/Line_moir%C3%A9",
    quote="The true pattern periods T_b, T_r, and T_m (along the axes perpendicular to pattern lines) … "
    "α_m = arctan((T_b·sin α_r − T_r·sin α_b)/(T_b·cos α_r − T_r·cos α_b)) … the period T_m of moiré pattern (along "
    "the axis perpendicular to moiré bands): T_m = T_b·T_r/√(T_b² + T_r² − 2·T_b·T_r·cos(α_r − α_b))",
)
_ENVELOPE = Source(
    cite="Wikipedia, “Moiré pattern”, §Calculations, Mathematical function approach",
    url="https://en.wikipedia.org/wiki/Moir%C3%A9_pattern",
    quote="f₃ = (f₁ + f₂)/2 = 1/2 + (sin(k₁x) + sin(k₂x))/4 = (1 + sin(Ax) cos(Bx))/2 … B = (k₁ − k₂)/2. … "
    "Other one-dimensional moiré effects include the classic beat frequency tone which is heard when two pure notes "
    "of almost identical pitch are sounded simultaneously. This is an acoustic version of the moiré effect in the "
    "one dimension of time",
)
_BEAT = Source(
    cite="Wikipedia, “Beat (acoustics)”",
    url="https://en.wikipedia.org/wiki/Beat_(acoustics)",
    quote="the sum of two unit-amplitude sine waves can be expressed as a carrier wave of frequency ½(f₁ + f₂) whose "
    "amplitude is modulated by an envelope wave of frequency ½(f₁ − f₂) … The envelope is perceived to have twice "
    "the frequency of the modulating cosine, which means the audible beat frequency (if it is in the audible range) "
    "is: f_beat = f₁ − f₂.",
)

_MM = 1e-3
#: The page's sheets: lines 1 mm apart, the top one turned by 5°.
_TURNED = engine.Moire()
#: Two parallel sheets, 1 mm and 1.05 mm: the 21st line of the first meets the 20th of the second.
_PARALLEL_SHEETS = engine.Moire(period_m=1.00 * _MM, top_period_m=1.05 * _MM, angle_deg=0.0)
#: How far the top sheet is slid across its lines for the speedup.
_SLIDE_M = 0.01 * _MM
#: Lines of two spacings at an angle: 1 mm under, 1.1 mm on top, turned by 10°.
_INCLINED_SHEETS = engine.Moire(period_m=1.00 * _MM, top_period_m=1.10 * _MM, angle_deg=10.0)
#: 1000 and 800 lines a metre, parallel.
_BEATING = engine.Moire(period_m=1.00 * _MM, top_period_m=1.25 * _MM, angle_deg=0.0)
#: The cut across the bands is read every this far before the search.
_STEP_M = 0.02 * _MM


def _lowest(f: Callable[[float], float], left: float, right: float) -> float:
    """Where ``f`` is least on [left, right], by golden-section search."""
    ratio = (math.sqrt(5) - 1) / 2
    a, b = left, right
    c, d = b - ratio * (b - a), a + ratio * (b - a)
    for _ in range(300):
        if f(c) < f(d):
            b, d = d, c
            c = b - ratio * (b - a)
        else:
            a, c = c, d
            d = a + ratio * (b - a)
        if b - a < 1e-16:
            break
    return (a + b) / 2


def _darks(sheets: engine.Moire, direction_deg: float, start_m: float, stop_m: float) -> list[float]:
    """The dark bands along a cut through the bottom sheet's middle in
    ``direction_deg`` (counter-clockwise from the bottom sheet's x axis): the
    page's light seen from afar read every :data:`_STEP_M`, each low point then
    found by golden-section search between its neighbours."""
    ux, uy = math.cos(math.radians(direction_deg)), math.sin(math.radians(direction_deg))

    def light(t: float) -> float:
        return engine.seen(sheets, t * ux, t * uy)

    n = round((stop_m - start_m) / _STEP_M)
    ts = [start_m + i * _STEP_M for i in range(n + 1)]
    values = [light(t) for t in ts]
    return [
        _lowest(light, ts[i - 1], ts[i + 1])
        for i in range(1, n)
        if values[i] < values[i - 1] and values[i] <= values[i + 1]
    ]


def _spacing_m(sheets: engine.Moire, direction_deg: float, reach_m: float) -> float:
    """The page's dark bands along the cut, their mean spacing."""
    found = _darks(sheets, direction_deg, -reach_m, reach_m)
    return (found[-1] - found[0]) / (len(found) - 1)


def _rotated_hand() -> float:
    """``D = (p/2)/sin(α/2)``."""
    p, alpha = _TURNED.period_m, math.radians(_TURNED.angle_deg)
    return (p / 2) / math.sin(alpha / 2)


def _rotated_measured() -> float:
    """The pale lines make α/2 with the perpendicular of each pattern's line:
    the bottom sheet's lines run up the page, their perpendicular is the x axis,
    so the bands run at α/2 and the cut across them at 90° + α/2."""
    return _spacing_m(_TURNED, 90 + _TURNED.angle_deg / 2, 30 * _MM)


def _parallel_hand() -> float:
    """``2d = p²/δp + p``."""
    p = _PARALLEL_SHEETS.period_m
    dp = _PARALLEL_SHEETS.top_period_m - p
    return p * p / dp + p


def _band_m(sheets: engine.Moire) -> float:
    """The dark band between the middle's pale one and the next, 0 to 21 mm along x."""
    (found,) = _darks(sheets, 0.0, 0.0, 21 * _MM)
    return found


def _speedup_hand() -> float:
    """``v_m/v_r = p_b/(p_b − p_r)``: the bottom sheet the base layer, the top one revealing."""
    p_b, p_r = _PARALLEL_SHEETS.period_m, _PARALLEL_SHEETS.top_period_m
    return p_b / (p_b - p_r)


def _speedup_measured() -> float:
    """The page's dark band before and after the top sheet slides by
    :data:`_SLIDE_M` across its lines (along x), the band's move over the sheet's."""
    slid = engine.Moire(
        period_m=_PARALLEL_SHEETS.period_m,
        top_period_m=_PARALLEL_SHEETS.top_period_m,
        angle_deg=0.0,
        x_m=_SLIDE_M,
    )
    return (_band_m(slid) - _band_m(_PARALLEL_SHEETS)) / _SLIDE_M


def _inclined_angles() -> tuple[float, float]:
    """The source's angles are the lines' own inclinations: the bottom sheet's
    run up the page (α_b = 90°), the top one's turned by θ more."""
    return 90.0, 90.0 + _INCLINED_SHEETS.angle_deg


def _inclined_hand() -> float:
    """``T_m = T_b·T_r/√(T_b² + T_r² − 2·T_b·T_r·cos(α_r − α_b))``."""
    t_b, t_r = _INCLINED_SHEETS.period_m, _INCLINED_SHEETS.top_period_m
    a_b, a_r = _inclined_angles()
    return t_b * t_r / math.sqrt(t_b**2 + t_r**2 - 2 * t_b * t_r * math.cos(math.radians(a_r - a_b)))


def _inclined_measured() -> float:
    """Across the bands, at α_m + 90°, α_m from the source's arctan (a line's
    direction, so its branch does not matter)."""
    t_b, t_r = _INCLINED_SHEETS.period_m, _INCLINED_SHEETS.top_period_m
    a_b, a_r = (math.radians(a) for a in _inclined_angles())
    alpha_m = math.degrees(
        math.atan((t_b * math.sin(a_r) - t_r * math.sin(a_b)) / (t_b * math.cos(a_r) - t_r * math.cos(a_b)))
    )
    return _spacing_m(_INCLINED_SHEETS, alpha_m + 90, 15 * _MM)


def _beat_hand() -> float:
    """``f_beat = |f₁ − f₂|``, the lines a metre of the two sheets for the frequencies."""
    return abs(1 / _BEATING.period_m - 1 / _BEATING.top_period_m)


def _beat_measured() -> float:
    """Dark bands a metre in the page's light along 0.1 m across the lines."""
    found = _darks(_BEATING, 0.0, 0.0, 100 * _MM)
    return (len(found) - 1) / (found[-1] - found[0])


def _setting(sheets: engine.Moire) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the two spacings, the turn and the top sheet's middle."""
    return {
        "period_m": sheets.period_m,
        "top_period_m": sheets.top_period_m,
        "angle_deg": sheets.angle_deg,
        "x_m": sheets.x_m,
        "y_m": sheets.y_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="rotated",
        unit="mm",
        expected=lambda: _rotated_hand() / _MM,
        measured=lambda: _rotated_measured() / _MM,
        # Each dark band found to some 10⁻¹⁶ m, five bands apart: 10⁻¹³ at most.
        tolerance=1e-9,
        sources=(_ROTATED,),
        setting=_setting(_TURNED),
    ),
    Case(
        key="parallel",
        unit="mm",
        expected=lambda: _parallel_hand() / _MM,
        measured=lambda: _spacing_m(_PARALLEL_SHEETS, 0.0, 50 * _MM) / _MM,
        # As above.
        tolerance=1e-9,
        sources=(_PARALLEL,),
        setting=_setting(_PARALLEL_SHEETS),
    ),
    Case(
        key="speedup",
        unit="",
        expected=_speedup_hand,
        measured=_speedup_measured,
        # The band moves 0.2 mm; each place found to some 10⁻¹⁶ m.
        tolerance=1e-9,
        sources=(_SPEEDUP,),
        setting=_setting(_PARALLEL_SHEETS),
    ),
    Case(
        key="inclined",
        unit="mm",
        expected=lambda: _inclined_hand() / _MM,
        measured=lambda: _inclined_measured() / _MM,
        # As the first.
        tolerance=1e-9,
        sources=(_INCLINED,),
        setting=_setting(_INCLINED_SHEETS),
    ),
    Case(
        key="beat",
        unit="1/m",
        expected=_beat_hand,
        measured=_beat_measured,
        # Twenty bands over 0.1 m, each found to some 10⁻¹⁶ m.
        tolerance=1e-9,
        sources=(_ENVELOPE, _BEAT),
        derived=True,
        setting=_setting(_BEATING),
    ),
)
