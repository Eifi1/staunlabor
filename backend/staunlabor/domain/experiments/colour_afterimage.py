"""The afterimage: stare at a coloured cross, look at plain grey, and a colour stands there that nobody drew.

The exhibit (the page ``afterimage``) is a coloured cross on a grey field of the
same brightness, a dot to keep the eye on, and the field left empty after the
stare. The visitor sees the afterimage with his own eyes; the engine works out
what the model expects him to see, and how strong and how large it is.

**The cones' share.** The eye has three kinds of cones, L, M and S. A colour's
``X, Y, Z`` (CIE 1931) become the three excitations by the Hunt–Pointer–Estévez
matrix, here always taken relative to the grey's, so the grey is ``1, 1, 1``.
While the eye rests on the cross, each kind drifts towards what it is given, and
answers the grey afterwards by the inverse of that: ``a = 1/(1 + s·(i − 1))``,
``i`` the cross's excitation, ``s`` how far the drift has got. This is von Kries'
rule, one factor for each kind of cone, and the model of C. Witzel, "The
non-opponent nature of colour afterimages", *Communications Psychology* 3, 154
(2025): the grey over the inducer, cone by cone. The three answers, turned back
into a colour, are the afterimage.

**How far the drift goes** (``MOST``). Afterimages are paler than what makes
them. Witzel's experiment 1b showed inducers of chroma 71 and let them be matched
with comparisons of chroma 30, and he took that chroma for the adaptation; so
here the drift goes at most 30/71 of the way. This module moves in a straight
line in the cones' excitations, Witzel in CIELUV; the hues differ by a degree or
two. Nothing is fitted to the hues.

**How it builds up and fades.** Kelly and Martinez-Uriegas, "Measurements of
chromatic and achromatic afterimages", *J. Opt. Soc. Am. A* 10, 29 (1993; only
the abstract was read): "both types of afterimage build up and decay
exponentially, with a (1/e) time constant of 4-8 s". ``TAU_S`` is the middle, 6 s.

**The colours.** Hue and chroma are CIELUV's, at the lightness 70 of the
experiment, for the white of an sRGB screen (D65). The chroma is the
experiment's 71 where the screen can show it, else the most it can. The
*opposite* colour lies half a turn away, on the straight line through the grey.

**The measurement.** ``MEASURED_DEG`` are the mean hues 50 to 52 people matched
to the afterimages of 24 inducers after 30 s (Witzel 2025, supplementary Table
S2, experiment 1b; CC BY 4.0). The white point there was a little warmer
(x = 0.3304, y = 0.3526) than this page's.

**The size on a wall** (:func:`wall_scale`): the afterimage keeps its angle, so
on a wall ``D`` away it covers ``D/d`` times the cross's width (Emmert 1881).
How large it *looks* grows less than that (Lou 2007, as Wikipedia's "Emmert's
law" has it).

**What it leaves out.** The visitor's own cones (one standard observer for
all, no colour vision deficiency), the eye's small movements, the edges, the
retina's later stages, which hold the signal and lengthen it, and the faster and
slower parts of adaptation. What tires in the cones, and whether "tires" is the
word, the model does not say.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments import colour

Triple = tuple[float, float, float]

#: The Hunt–Pointer–Estévez matrix, ``X, Y, Z`` to L, M, S, for an equal-energy white.
TO_CONES: tuple[Triple, ...] = (
    (0.38971, 0.68898, -0.07868),
    (-0.22981, 1.18340, 0.04641),
    (0.0, 0.0, 1.0),
)
#: The sRGB screen's white, D65, ``Y = 1``.
WHITE: Triple = (0.9505, 1.0, 1.089)
#: The lightness ``L*`` of the field and of every cross, and the experiment's chroma.
LIGHTNESS = 70.0
CHROMA = 71.0
#: The chroma of the experiment's comparison colours, and so the furthest the cones drift.
MATCHED_CHROMA = 30.0
MOST = MATCHED_CHROMA / CHROMA
#: The time constant of build-up and decay, s: the middle of the measured 4 to 8.
TAU_S = 6.0
#: How far the screen is taken to be from the eye, m (assumed).
READING_M = 0.5
#: Every how many degrees the experiment had an inducer, from 0, and the mean hue matched to each afterimage.
MEASURED_STEP_DEG = 15.0
MEASURED_DEG = (
    179.0, 201.4, 222.4, 240.3, 247.6, 263.4, 273.8, 284.0, 296.2, 315.6, 330.2, 349.5,
    3.5, 17.5, 25.9, 34.8, 48.6, 67.0, 84.3, 107.5, 123.3, 132.8, 146.3, 155.6,
)  # fmt: skip
#: The names the page gives hues at this lightness, each up to its angle; from the last on, pink again.
NAMES: tuple[tuple[str, float], ...] = (
    ("pink", 20.0),
    ("orange", 62.0),
    ("yellow", 105.0),
    ("green", 158.0),
    ("turquoise", 205.0),
    ("blue", 250.0),
    ("violet", 295.0),
    ("pink", 360.0),
)
#: Halvings of the search for the most colour a screen can show: down to a float's last bits.
HALVINGS = 60


@dataclass(frozen=True)
class Stare:
    #: The cross's hue, CIELUV degrees.
    hue_deg: float = 135.0
    #: How long the eye rests on it, s.
    stare_s: float = 20.0
    #: How far the wall is one looks at afterwards, m.
    wall_m: float = 2.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.hue_deg) and 0 <= self.hue_deg < 360):
            raise ValueError("a hue is 0 to under 360 degrees")
        if not (math.isfinite(self.stare_s) and 1 <= self.stare_s <= 60):
            raise ValueError("a stare lasts 1 to 60 s")
        if not (math.isfinite(self.wall_m) and 0.5 <= self.wall_m <= 10):
            raise ValueError("the wall is 0.5 to 10 m away")


def _uv(xyz: Sequence[float]) -> tuple[float, float]:
    """CIE 1976 ``u', v'``."""
    d = xyz[0] + 15 * xyz[1] + 3 * xyz[2]
    return 4 * xyz[0] / d, 9 * xyz[1] / d


def colour_xyz(hue_deg: float, chroma: float) -> Triple:
    """``X, Y, Z`` of the colour at ``LIGHTNESS`` with this CIELUV hue and chroma."""
    un, vn = _uv(WHITE)
    angle = math.radians(hue_deg)
    u = un + chroma * math.cos(angle) / (13 * LIGHTNESS)
    v = vn + chroma * math.sin(angle) / (13 * LIGHTNESS)
    y = ((LIGHTNESS + 16) / 116) ** 3
    return 9 * y * u / (4 * v), y, y * (12 - 3 * u - 20 * v) / (4 * v)


def hue_chroma(xyz: Sequence[float]) -> tuple[float, float]:
    """A colour's CIELUV hue, 0 to 360 degrees, and chroma."""
    un, vn = _uv(WHITE)
    u, v = _uv(xyz)
    lightness = 116 * xyz[1] ** (1 / 3) - 16
    a, b = 13 * lightness * (u - un), 13 * lightness * (v - vn)
    return math.degrees(math.atan2(b, a)) % 360, math.hypot(a, b)


def _on_the_screen(hue_deg: float, chroma: float) -> bool:
    return all(0 <= c <= 1 for c in colour.linear_rgb(colour_xyz(hue_deg, chroma)))


def chroma_of(hue_deg: float) -> float:
    """The cross's chroma: the experiment's 71, or the most a screen shows at this hue."""
    if _on_the_screen(hue_deg, CHROMA):
        return CHROMA
    low, high = 0.0, CHROMA
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _on_the_screen(hue_deg, middle):
            low = middle
        else:
            high = middle
    return low


def _lms(xyz: Sequence[float]) -> Triple:
    long, middle, short = (row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2] for row in TO_CONES)
    return long, middle, short


def cones(xyz: Sequence[float]) -> Triple:
    """How much light excites the L, M and S cones, the grey field's 1 each."""
    own, grey = _lms(xyz), _lms(colour_xyz(0.0, 0.0))
    return own[0] / grey[0], own[1] / grey[1], own[2] / grey[2]


def from_cones(relative: Sequence[float]) -> Triple:
    """``X, Y, Z`` for the cones' answers relative to the grey: :func:`cones` turned round."""
    grey = _lms(colour_xyz(0.0, 0.0))
    long, middle, z = (r * g for r, g in zip(relative, grey, strict=True))
    (a, b, c), (d, e, f), _ = TO_CONES
    left, right = long - c * z, middle - f * z
    det = a * e - b * d
    return (e * left - b * right) / det, (a * right - d * left) / det, z


def strength(stare_s: float, away_s: float = 0.0) -> float:
    """How far the drift has got, of the furthest it goes: ``(1 − e^(−t/τ))·e^(−t'/τ)``."""
    if not (stare_s >= 0 and away_s >= 0):
        raise ValueError("times are naught or more")
    return (1 - math.exp(-stare_s / TAU_S)) * math.exp(-away_s / TAU_S)


def answers(excited: Sequence[float], share: float) -> Triple:
    """How the three cones answer the plain grey after the stare, unrested cones' answer 1."""
    if not 0 <= share <= 1:
        raise ValueError("a share is naught to one")
    long, middle, short = (1 / (1 + MOST * share * (i - 1)) for i in excited)
    return long, middle, short


def afterimage(hue_deg: float, chroma: float, share: float) -> Triple:
    """``X, Y, Z`` of the grey as the eye takes it where the cross stood."""
    return from_cones(answers(cones(colour_xyz(hue_deg, chroma)), share))


def off_opposite(hue_deg: float, after_deg: float) -> float:
    """How far an afterimage's hue lies from the opposite of ``hue_deg``, −180 to 180 degrees."""
    return (after_deg - hue_deg) % 360 - 180


def modelled_deg(hue_deg: float) -> float:
    """The model's afterimage hue for the experiment's inducer: chroma 71, fully built up."""
    return hue_chroma(afterimage(hue_deg, CHROMA, 1.0))[0]


def name_of(hue_deg: float) -> str:
    """The page's word for a hue."""
    return next(name for name, until in NAMES if hue_deg < until)


@dataclass(frozen=True)
class Agreement:
    #: How closely the model's shifts off the opposite follow the measured ones: Pearson's r.
    correlation: float
    #: The usual miss of the model and of the opposite colour, degrees (root mean square).
    model_miss_deg: float
    opposite_miss_deg: float


def agreement() -> Agreement:
    """The model against the 24 measured hues."""
    hues = [k * MEASURED_STEP_DEG for k in range(len(MEASURED_DEG))]
    measured = [off_opposite(h, m) for h, m in zip(hues, MEASURED_DEG, strict=True)]
    model = [off_opposite(h, modelled_deg(h)) for h in hues]
    n = len(hues)
    mean_a, mean_b = sum(measured) / n, sum(model) / n
    both = sum((a - mean_a) * (b - mean_b) for a, b in zip(measured, model, strict=True))
    spread = math.sqrt(sum((a - mean_a) ** 2 for a in measured) * sum((b - mean_b) ** 2 for b in model))
    return Agreement(
        correlation=both / spread,
        model_miss_deg=math.sqrt(sum((a - b) ** 2 for a, b in zip(measured, model, strict=True)) / n),
        opposite_miss_deg=math.sqrt(sum(a**2 for a in measured) / n),
    )


def wall_scale(wall_m: float) -> float:
    """``D/d``: how many times the cross's width the afterimage covers on the wall."""
    if not (math.isfinite(wall_m) and wall_m > 0):
        raise ValueError("a wall is some way off")
    return wall_m / READING_M


@dataclass(frozen=True)
class AfterimageFigures:
    #: The cross: its chroma, its colour on the screen, its share of the three cones.
    chroma: float
    cross_rgb: Triple
    excited: Triple
    #: How far the drift got, of the furthest; the cones' answers to the grey as the eye turns away.
    built: float
    answers: Triple
    #: The afterimage at that moment: hue, chroma, colour on the screen, name.
    after_deg: float
    after_chroma: float
    after_rgb: Triple
    after_name: str
    #: The opposite hue, the same chroma as the afterimage, and how far the afterimage lies from it.
    opposite_deg: float
    opposite_rgb: Triple
    off_deg: float
    #: How long until half of it is left, s, and its width on the wall in crosses.
    half_s: float
    wall_scale: float


def figures(s: Stare) -> AfterimageFigures:
    """The page's numbers for one stare."""
    chroma = chroma_of(s.hue_deg)
    cross = colour_xyz(s.hue_deg, chroma)
    excited, built = cones(cross), strength(s.stare_s)
    after = afterimage(s.hue_deg, chroma, built)
    after_deg, after_chroma = hue_chroma(after)
    opposite_deg = (s.hue_deg + 180) % 360
    return AfterimageFigures(
        chroma=chroma,
        cross_rgb=colour.on_screen(colour.linear_rgb(cross)),
        excited=excited,
        built=built,
        answers=answers(excited, built),
        after_deg=after_deg,
        after_chroma=after_chroma,
        after_rgb=colour.on_screen(colour.linear_rgb(after)),
        after_name=name_of(after_deg),
        opposite_deg=opposite_deg,
        opposite_rgb=colour.on_screen(colour.linear_rgb(colour_xyz(opposite_deg, after_chroma))),
        off_deg=off_opposite(s.hue_deg, after_deg),
        half_s=TAU_S * math.log(2),
        wall_scale=wall_scale(s.wall_m),
    )
