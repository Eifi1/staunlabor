"""The rings under the lens: Newton's rings, the thin gap between a curved lens
and a glass plate seen in the light of a sodium lamp, a laser or the day, and a
flat laid on a plate that is not quite flat.

The exhibit is a lens lying on a glass plate. In white light the point where
they touch looks like any glass; in the yellow light of a sodium lamp dark and
bright rings circle it, the middle dark. Water let into the gap draws the rings
in; on a plate with a hollow they bend round it, and under a flat the fringes are
the plate's contour lines, half a wavelength of height apart.

**The gap** (:func:`gap_m`). A lens of radius ``R`` touching the plate leaves
``t = r²/(2R)`` of gap at ``r`` from the contact (Wikipedia, "Newton's rings":
"to a good approximation"; Newton's own rule in *Opticks*, book II, part I,
observation 6: the sphere's diameter "is to the Semi-diameter of this fifth dark
Ring … so is this Semi-diameter to the thickness of the Air"). A flat touches the
plate along its edge :data:`FLAT_EDGE_M` from the middle and rises from there by
its wedge, ``t = α·(x + 20 mm)`` (Wikipedia, "Optical flat": "a tiny optical
wedge of air … straight, parallel interference fringes"). A hollow in the plate
adds its depth: a smooth dip, ``h·exp(−d²/w²)``, :data:`HOLLOW_WIDTH_M` wide and
:data:`HOLLOW_AT_M` right of the middle (assumed: any small hollow shows the same
contour lines).

**Two reflections, and the rest** (:func:`share`). Light from above is reflected
at the lens's underside, from its glass into the gap, and at the plate's top,
from the gap into its glass. At right angles each reflects the amplitude
``r = (n₁ − n₂)/(n₁ + n₂)`` (Wikipedia, "Fresnel equations": ``R₀ = |(n₁ −
n₂)/(n₁ + n₂)|²``), negative where the light meets a denser medium: there the wave
is turned over, half a wavelength ("a phase shift of 180° … if the refractive
index of the medium the light is travelling through is less than the refractive
index of the material it is striking", Wikipedia, "Thin-film interference").
The two reflections and every further one between the surfaces add up to
``R = (r₁² + r₂² + 2r₁r₂·cos φ)/(1 + r₁²r₂² + 2r₁r₂·cos φ)``, ``φ = 4π·n·t/λ``:
the Airy distribution of Wikipedia's "Fabry–Pérot interferometer" (its ``A′_refl``,
the mirrors' signs written into ``r₁`` and ``r₂``; derived). Seen from below,
through the plate, it is the light let through, ``T = 1 − R`` ("A′_trans +
A′_refl = 1"). At the contact the gap is gone and ``R = ((n_L − n_P)/(n_L + n_P))²``:
a lens on a plate of the same glass reflects nothing there, so the middle is
dark, though both waves have come the same way: one of them was turned over
(Thomas Young, 1802; Whittaker's account, 1910). Between a crown lens and a
flint plate an oil whose index lies between theirs turns both over or neither,
and the middle is bright: Young's test with "essence of sassafras".

**The light** (:func:`lines`). The sodium lamp's two lines, 588.995 and
589.592 nm in air, as bright as 1000 to 500 (NIST, "Strong Lines of Sodium");
their fringes drift apart and the rings wash out, to a third of their contrast,
after 493.5 rings, and are back after 987 (:func:`beat_rings`; Fizeau counted
983, D'Anna and Corridoni 2018). A laser's one line, by default a He–Ne laser's
632.8 nm. White light is daylight, taken as a glowing body at 5778 K, each
wavelength with its own rings and the whole seen by :mod:`colour` (the CIE 1931
observer, sRGB): coloured rings near the contact, white further out. Each of
daylight's 5 nm steps stands for its band, its fringe term averaged over it,
``sinc(Δφ/2)`` with ``Δφ = 4π·n·t·Δλ/λ²`` (:func:`fading`; derived): without it
the steps' own fringes beat with each other past some 8 µm of gap and gave
colours where daylight is white. The
wavelengths are in air and the gap's indices taken relative to air; air's own,
1.000293, moves no ring by more than its 0.03 %.

**The materials** (:data:`INDEX`). The lens is crown glass, 1.52, the middle of
Wikipedia's "Crown glass (pure) 1.50–1.54"; the plate crown or flint, 1.61, the
middle of "1.60–1.62". In the gap air, water (1.333) or an oil of 1.538,
safrole's, the bulk of oil of sassafras (PubChem, CID 5144: "Index of
refraction: 1.5381 at 20 °C/D").

**What it leaves out.** Light at a slant (the rings swell as the eye leaves the
axis, Newton's observation 7); the indices' change with the colour; the outer
faces of lens and plate; the glass's give when pressed (Newton's "the Rings
thereby become sensibly broader"); dust; the eye's own resolution, beyond
averaging what is finer than a pixel; a laser's speckle; each lamp line's own
width (D'Anna and Corridoni measured coherence lengths of 2 cm and more for a
lamp, far beyond the page's gaps).
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import STEP_NM, WAVELENGTHS_NM, lamp, linear_rgb, matching, seen

#: The sodium D lines in air, nm, and their intensities (NIST, "Strong Lines of
#: Sodium": 5889.950 Å at 1000, 5895.924 Å at 500).
D2_NM = 588.995
D1_NM = 589.592
D2_WEIGHT = 1000.0
D1_WEIGHT = 500.0
#: A He–Ne laser's line in air, nm (632.81646), the page's laser at first.
HENE_NM = 632.8
#: Daylight, as a glowing body at the sun's temperature, K.
DAYLIGHT_K = 5778.0
#: Refractive indices, relative to air.
INDEX = {"air": 1.0, "water": 1.333, "oil": 1.538, "crown": 1.52, "flint": 1.61}
LENS_GLASS = "crown"
#: Where the flat touches the plate, left of the middle, m; the hollow's middle
#: right of it and its width (to 1/e of its depth), m.
FLAT_EDGE_M = 0.02
HOLLOW_AT_M = 0.002
HOLLOW_WIDTH_M = 0.001
#: The rings counted in the page's figures.
TENTH = 10

LIGHTS = ("sodium", "mono", "white")
GLASSES = ("lens", "flat")
GAPS = ("air", "water", "oil")
PLATES = ("crown", "flint")
SIDES = ("above", "below")


def _choice(value: str, allowed: tuple[str, ...], what: str) -> None:
    if value not in allowed:
        raise ValueError(f"{what} is one of {', '.join(allowed)}")


def _within(value: float, lo: float, hi: float, message: str) -> None:
    if not (math.isfinite(value) and lo <= value <= hi):
        raise ValueError(message)


@dataclass(frozen=True)
class Rings:
    #: The light: the sodium lamp, light of one colour (a laser, or a prism's
    #: colour as Newton's), or daylight.
    light: str = "sodium"
    #: The one colour's wavelength in air, nm.
    mono_nm: float = HENE_NM
    #: What lies on the plate: the lens, or a flat.
    glass: str = "lens"
    #: R: the lens's radius of curvature, m.
    radius_m: float = 1.0
    #: The flat's wedge: how far its gap rises over a centimetre, µm.
    wedge_um_cm: float = 2.0
    #: What fills the gap, and the plate's glass.
    gap: str = "air"
    plate: str = "crown"
    #: The hollow in the plate: how deep, µm; naught for a flat plate.
    hollow_um: float = 0.0
    #: Seen from above (the light reflected) or from below (the light let through).
    seen: str = "above"
    #: The view's radius around the middle, mm.
    field_mm: float = 3.0

    def __post_init__(self) -> None:
        _choice(self.light, LIGHTS, "the light")
        _choice(self.glass, GLASSES, "the glass on the plate")
        _choice(self.gap, GAPS, "the gap's filling")
        _choice(self.plate, PLATES, "the plate's glass")
        _choice(self.seen, SIDES, "the side seen from")
        _within(self.mono_nm, 380, 780, "one colour's light is 380 to 780 nm")
        _within(self.radius_m, 0.1, 100, "the lens's radius is 0.1 to 100 m")
        _within(self.wedge_um_cm, 0, 100, "the flat's wedge rises naught to 100 µm a centimetre")
        _within(self.hollow_um, 0, 10, "the hollow is naught to 10 µm deep")
        _within(self.field_mm, 0.1, 50, "the view reaches 0.1 to 50 mm from the middle")


def gap_index(rings: Rings) -> float:
    """``n``: the gap's refractive index."""
    return INDEX[rings.gap]


def amplitudes(rings: Rings) -> tuple[float, float]:
    """``r₁, r₂``: the amplitude reflected at the lens's underside (glass into
    the gap) and at the plate's top (gap into glass), Fresnel's at right angles."""
    lens, gap, plate = INDEX[LENS_GLASS], gap_index(rings), INDEX[rings.plate]
    return (lens - gap) / (lens + gap), (gap - plate) / (gap + plate)


def reflectance(r1: float, r2: float, phase: float, fade: float = 1.0) -> float:
    """``R = (r₁² + r₂² + 2r₁r₂·cos φ)/(1 + r₁²r₂² + 2r₁r₂·cos φ)``: every
    reflection between the two surfaces added up; ``fade`` scales the fringe
    term for a band of wavelengths."""
    c = 2 * r1 * r2 * math.cos(phase) * fade
    return (r1 * r1 + r2 * r2 + c) / (1 + r1 * r1 * r2 * r2 + c)


def band_nm(rings: Rings) -> float:
    """The width each of the light's wavelengths stands for: daylight's steps,
    5 nm; naught for a lamp's or laser's lines, taken as sharp."""
    return STEP_NM if rings.light == "white" else 0.0


def fading(rings: Rings, gap_m: float, nm: float) -> float:
    """``sinc(Δφ/2)``, ``Δφ = 4π·n·t·Δλ/λ²``: a band's fringes averaged over
    the band, 1 for a sharp line, naught once the band holds a whole fringe more
    at one end than at the other."""
    half = 2 * math.pi * gap_index(rings) * gap_m * band_nm(rings) * 1e-9 / (nm * 1e-9) ** 2
    return 1.0 if half == 0 else math.sin(half) / half


def share(rings: Rings, gap_m: float, nm: float) -> float:
    """The share of the light at ``nm`` that comes back up (from above) or gets
    through (from below) where the gap is ``gap_m``."""
    if not (math.isfinite(gap_m) and gap_m >= 0):
        raise ValueError("a gap is naught or more")
    r1, r2 = amplitudes(rings)
    phase = 4 * math.pi * gap_index(rings) * gap_m / (nm * 1e-9)
    back = reflectance(r1, r2, phase, fading(rings, gap_m, nm))
    return back if rings.seen == "above" else 1 - back


def extremes(rings: Rings) -> tuple[float, float]:
    """The least and greatest share any gap gives: the Airy distribution at
    ``cos φ = ±1``."""
    r1, r2 = amplitudes(rings)
    ends = (reflectance(r1, r2, 0.0), reflectance(r1, r2, math.pi))
    if rings.seen == "below":
        ends = (1 - ends[0], 1 - ends[1])
    return min(ends), max(ends)


def centre_dark(rings: Rings) -> bool:
    """Whether the contact is a dark spot: its share the least of all."""
    low, high = extremes(rings)
    return share(rings, 0.0, D2_NM) < (low + high) / 2


def lines(rings: Rings) -> list[tuple[float, float]]:
    """The light's wavelengths in air, nm, each with its weight in the eye's
    brightness: the lamp's two lines, the laser's one, or daylight's spectrum
    times the observer's ``ȳ``."""
    if rings.light == "sodium":
        return [(D2_NM, D2_WEIGHT), (D1_NM, D1_WEIGHT)]
    if rings.light == "mono":
        return [(rings.mono_nm, 1.0)]
    return [(float(nm), p * matching(nm)[1]) for nm, p in zip(WAVELENGTHS_NM, lamp(DAYLIGHT_K), strict=True)]


def mean_nm(rings: Rings) -> float | None:
    """The wavelength whose rings a lamp's or laser's rings are: the laser's
    own, the mean of the sodium lines (589.3 nm; weighted 2 to 1, the rings' minima
    lie a hundredth of a per cent further in). None in daylight, whose rings are
    coloured."""
    if rings.light == "white":
        return None
    if rings.light == "sodium":
        return (D2_NM + D1_NM) / 2
    return rings.mono_nm


def step_nm(rings: Rings) -> float | None:
    """``λ/(2n)``: how much the gap grows from one ring to the next."""
    nm = mean_nm(rings)
    return None if nm is None else nm / (2 * gap_index(rings))


def hollow_m(rings: Rings, x_m: float, y_m: float) -> float:
    """``h·exp(−d²/w²)``: how deep the plate's hollow is at ``(x, y)``."""
    d2 = ((x_m - HOLLOW_AT_M) ** 2 + y_m * y_m) / HOLLOW_WIDTH_M**2
    return rings.hollow_um * 1e-6 * math.exp(-d2)


def gap_m(rings: Rings, x_m: float, y_m: float) -> float:
    """The gap at ``(x, y)`` from the middle: the lens's ``r²/(2R)`` or the
    flat's wedge, and the hollow's depth."""
    if rings.glass == "lens":
        upper = (x_m * x_m + y_m * y_m) / (2 * rings.radius_m)
    else:
        upper = rings.wedge_um_cm * 1e-4 * max(0.0, x_m + FLAT_EDGE_M)
    return upper + hollow_m(rings, x_m, y_m)


def dark_gap_m(rings: Rings, m: int) -> float:
    """The gap of the ``m``-th dark ring: ``m·λ/(2n)`` from a dark middle (its
    naught-th), ``(m − ½)·λ/(2n)`` from a bright one."""
    step = step_nm(rings)
    if step is None:
        raise ValueError("white light's rings are coloured, not dark")
    if isinstance(m, bool) or not isinstance(m, int) or m < 0:
        raise ValueError("a ring is counted naught or more")
    order = m if centre_dark(rings) else m - 0.5
    if order < 0:
        raise ValueError("a bright middle has no naught-th dark ring")
    return order * step * 1e-9


def ring_radius_m(rings: Rings, m: int) -> float:
    """``r = √(2R·t)``: the ``m``-th dark ring's radius under the lens, the
    plate flat: ``√(m·λ·R/n)`` from a dark middle."""
    if rings.glass != "lens":
        raise ValueError("only a lens makes rings")
    return math.sqrt(2 * rings.radius_m * dark_gap_m(rings, m))


def visibility(rings: Rings, path_m: float) -> float:
    """The fringes' contrast where the two waves' paths differ by ``path_m``
    (``2n·t``): the film's own, ``(high − low)/(high + low)``, times how far the
    light's lines stay in step, ``|Σ w·e^{2πi·path/λ}|/Σ w`` (each line's fringes
    added as light, not as waves: D'Anna and Corridoni's eq. 2), each of
    daylight's bands faded by :func:`fading`."""
    if not (math.isfinite(path_m) and path_m >= 0):
        raise ValueError("a path difference is naught or more")
    low, high = extremes(rings)
    pairs = lines(rings)
    gap = path_m / (2 * gap_index(rings))
    beat = abs(sum(w * fading(rings, gap, nm) * cmath.exp(2j * math.pi * path_m / (nm * 1e-9)) for nm, w in pairs))
    return (high - low) / (high + low) * beat / sum(w for _, w in pairs)


def beat_rings() -> float:
    """``λ̄/Δλ``: the rings from one wash-out of the sodium lamp's rings to the
    next, the mean of its lines over their difference."""
    return (D1_NM + D2_NM) / 2 / (D1_NM - D2_NM)


def washout_path_m() -> float:
    """The path difference at which the sodium lines' fringes are half a
    fringe apart: ``1/(2·(1/λ₂ − 1/λ₁))``, the first wash-out."""
    return 1 / (2 * (1 / (D2_NM * 1e-9) - 1 / (D1_NM * 1e-9)))


def line_colour(nm: float) -> tuple[float, float, float]:
    """A line's light as the screen's linear red, green and blue, its brightest
    channel full (as the double slit's laser)."""
    rgb = linear_rgb(matching(nm))
    top = max(rgb)
    r, g, b = (c / top for c in rgb)
    return r, g, b


def colour(rings: Rings, gap: float) -> tuple[float, float, float]:
    """The gap's light as the screen's linear red, green and blue: a lamp's or
    laser's line its colour times the share against the greatest; daylight each
    wavelength its share, relative to its own white."""
    _, high = extremes(rings)
    if rings.light == "white":
        return seen(lamp(DAYLIGHT_K), [share(rings, gap, nm) / high for nm in WAVELENGTHS_NM])
    pairs = lines(rings)
    light = sum(w * share(rings, gap, nm) for nm, w in pairs) / (high * sum(w for _, w in pairs))
    r, g, b = (c * light for c in line_colour(mean_nm(rings) or D2_NM))
    return r, g, b


def span_m(rings: Rings) -> tuple[float, float]:
    """The least and greatest gap across the view, the hollow left out: the
    lens's naught to its edge's, the flat's from its left edge to its right."""
    field = rings.field_mm * 1e-3
    if rings.glass == "lens":
        return 0.0, field * field / (2 * rings.radius_m)
    rise = rings.wedge_um_cm * 1e-4
    return rise * max(0.0, FLAT_EDGE_M - field), rise * (FLAT_EDGE_M + field)


def dark_rings_between(rings: Rings, low_m: float, high_m: float) -> int:
    """How many dark rings' gaps lie above ``low_m`` and up to ``high_m``: the
    orders ``m`` (or ``m − ½`` from a bright middle) past naught, counted."""
    step = step_nm(rings)
    if step is None:
        raise ValueError("white light's rings are coloured, not dark")
    if not (math.isfinite(low_m) and math.isfinite(high_m) and 0 <= low_m <= high_m):
        raise ValueError("a span of gaps runs up from naught")
    shift = 0.0 if centre_dark(rings) else 0.5
    unit = step * 1e-9
    return math.floor(high_m / unit + shift) - math.floor(low_m / unit + shift)


@dataclass(frozen=True)
class RingsFigures:
    #: Whether the contact is dark; its share, and the least and greatest of any gap, %.
    centre_dark: bool
    centre_pct: float
    low_pct: float
    high_pct: float
    #: The film's own contrast, (high − low)/(high + low), and the rings' at the view's edge.
    contrast: float
    edge_contrast: float
    #: The wavelength the rings are of and the gap from ring to ring, nm; None in daylight.
    mean_nm: float | None
    step_nm: float | None
    #: The first and the tenth dark ring's radius under the lens, mm.
    first_mm: float | None
    tenth_mm: float | None
    #: The dark rings in the view, and the gap at its right edge, µm.
    rings_in_view: int | None
    edge_gap_um: float
    #: The flat's fringes apart, mm; None for the lens or a flat without a wedge.
    spacing_mm: float | None
    #: The hollow's depth in rings.
    hollow_rings: float | None
    #: The sodium lamp's rings to the first wash-out, back in step, its radius under the lens, mm.
    washout_rings: float | None
    beat_rings: float | None
    washout_mm: float | None


def _lens_figures(rings: Rings) -> tuple[float | None, float | None, float | None]:
    """The first and tenth dark ring and the wash-out's radius, under a lens in a lamp's or laser's light."""
    if rings.glass != "lens" or rings.light == "white":
        return None, None, None
    washout = None
    if rings.light == "sodium":
        washout = math.sqrt(2 * rings.radius_m * washout_path_m() / (2 * gap_index(rings))) * 1e3
    return ring_radius_m(rings, 1) * 1e3, ring_radius_m(rings, TENTH) * 1e3, washout


def figures(rings: Rings) -> RingsFigures:
    """The page's numbers for ``rings``."""
    low, high = extremes(rings)
    step = step_nm(rings)
    span = span_m(rings)
    first, tenth, washout = _lens_figures(rings)
    rise = rings.wedge_um_cm * 1e-4
    sodium = rings.light == "sodium"
    return RingsFigures(
        centre_dark=centre_dark(rings),
        centre_pct=100 * share(rings, 0.0, D2_NM),
        low_pct=100 * low,
        high_pct=100 * high,
        contrast=(high - low) / (high + low),
        edge_contrast=visibility(rings, 2 * gap_index(rings) * span[1]),
        mean_nm=mean_nm(rings),
        step_nm=step,
        first_mm=first,
        tenth_mm=tenth,
        rings_in_view=None if step is None else dark_rings_between(rings, *span),
        edge_gap_um=span[1] * 1e6,
        spacing_mm=step * 1e-6 / rise if step is not None and rings.glass == "flat" and rise > 0 else None,
        hollow_rings=None if step is None else rings.hollow_um * 1e3 / step,
        washout_rings=washout_path_m() / ((D2_NM + D1_NM) / 2 * 1e-9) if sodium else None,
        beat_rings=beat_rings() if sodium else None,
        washout_mm=washout,
    )
