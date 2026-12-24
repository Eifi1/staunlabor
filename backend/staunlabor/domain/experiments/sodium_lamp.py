"""Under one yellow lamp a red shirt is grey, and a green one too (the page ``sodium``):
the lamp's light, what each thing throws back of it, and the colour the eye makes of that.

**The lamps** (:func:`lines`). Each is a list of wavelengths with a strength. The sodium
lamp's list has two entries, the D lines at 588.995 and 589.592 nm, two to one as in
NIST's table of a free atom's lines (a real lamp's vapour swallows some of its own light,
which evens them out; so close together it makes no odds). A real low-pressure lamp's
light is "virtually monochromatic": it also holds a little neon and argon, left out here.
Beside it stand daylight and a white LED (the CIE's standard illuminants D65 and LED-B3),
a candle taken as a black body of 1850 K, and a lamp of the visitor's own: a band of even
strength, as wide as he likes, summed at :data:`BAND_STEPS` places.

**The twin** (:func:`twin_lines`). Red light of 640 nm and green light of 550 nm, mixed so
that the first colour coordinate ``x`` is the sodium lamp's: the eye sees very nearly the
same yellow (``y`` differs by 0.0015), two lamps no one tells apart by looking at them. The
things under them do: they are lit by other wavelengths. That is metamerism, and the
page's trick.

**The things** (:data:`REFLECTANCE`). Seven fields of a real colour chart, the ColorChecker,
as Noboru Ohta measured them, 380 to 780 nm every 5 nm: how much of each wavelength a
painted square throws back. The page draws them as shirts, fruit and a jug; no shirt or
lemon was measured.

**What reaches the eye** (:func:`tristimulus_of`). Lamp times reflectance, wavelength by
wavelength, then the CIE's standard observer (:mod:`colour`): three sums ``X, Y, Z``. If the
lamp has one wavelength only, all three sums are the lamp's times the same number, the
reflectance there. Every thing then has the lamp's own colour, and only this number,
how bright, tells one from the other. That holds for any single wavelength, not just
sodium's.

**The colour** (:func:`seen`). CIELAB, with the lamp's own light as white: ``L*`` is how
light a thing looks, ``C*`` how far it is from grey. So the eye is taken as wholly used to
the lamp. :func:`colour_left` is the mean ``C*`` of the six coloured things, daylight's
mean taken as 1.

**The picture** (:func:`screen`). Either as a camera set to daylight takes it, the lamp's
colour lying over everything, or as the wholly adapted eye would have it, the lamp's light
drawn white (each of ``X, Y, Z`` divided by the lamp's, as CIELAB does).

**What it leaves out.** A real eye gets used to a strongly coloured light only in part and
goes on seeing yellow; it also guesses colours it remembers. Every thing is matt and evenly
lit, none lights another, none glows by itself (a fluorescent dye turns some light into
another wavelength and keeps a colour even here). High-pressure sodium lamps, the usual orange street lamps,
have broadened lines and more of them, and leave some colour.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments import colour

Lamp = Literal["sodium", "day", "led", "candle", "twin", "own"]
LAMPS: tuple[str, ...] = ("sodium", "day", "led", "candle", "twin", "own")
Eye = Literal["camera", "used"]

#: Sodium's D lines in air, nm, and their strengths (NIST's intensities 80 000 and 40 000).
SODIUM_LINES: tuple[tuple[float, float], ...] = ((588.995, 2.0), (589.592, 1.0))
#: The twin's green and red light, nm.
TWIN_GREEN_NM, TWIN_RED_NM = 550.0, 640.0
#: A candle's flame as a black body, K.
CANDLE_K = 1850.0

#: The visitor's own lamp: where its band may stand and how wide it may be, nm, and at how
#: many places it is summed.
CENTRE_FROM_NM, CENTRE_TO_NM = 450.0, 640.0
WIDTH_FROM_NM, WIDTH_TO_NM = 1.0, 100.0
BAND_STEPS = 41

#: Daylight's white in the screen's scale (D65, ``Y`` = 1).
WHITE: tuple[float, float, float] = (0.95047, 1.0, 1.08883)
#: CIELAB's bend: under its cube the cube root gives way to a straight line.
LAB_DELTA = 6 / 29


def _table(text: str) -> tuple[float, ...]:
    return tuple(float(word) for word in text.split())


#: The CIE's standard daylight D65 and white LED (LED-B3, blue light and a phosphor) at
#: ``colour.WAVELENGTHS_NM``, the first with its value at 560 nm as 1.
DAYLIGHT = _table(
    """
    0.499755 0.523118 0.546482 0.687015 0.827549 0.871204 0.91486 0.924589 0.934318 0.90057 0.866823 0.957736
    1.04865 1.10936 1.17008 1.1741 1.17812 1.16336 1.14861 1.15392 1.15923 1.12367 1.08811 1.09082 1.09354
    1.08578 1.07802 1.06296 1.0479 1.06239 1.07689 1.06047 1.04405 1.04225 1.04046 1.02023 1 0.981671 0.963342
    0.960611 0.95788 0.922368 0.886856 0.893459 0.900062 0.898026 0.895991 0.886489 0.876987 0.854936 0.832886
    0.834939 0.836992 0.81863 0.800268 0.801207 0.802146 0.812462 0.822778 0.80281 0.782842 0.740027 0.697213
    0.706652 0.716091 0.72979 0.74349 0.679765 0.61604 0.657448 0.698856 0.724863 0.75087 0.693398 0.635927
    0.550054 0.464182 0.566118 0.668054 0.650941 0.633828
    """
)
WHITE_LED = _table(
    """
    0 0 0.01 0.02 0.05 0.11 0.25 0.56 1.2 2.37 4.24 7.17 12.11 17.7 18.87 14.58 9.9 7.53 6.02 5.11 5.17 5.82
    6.77 7.88 8.94 9.82 10.52 11.06 11.51 11.93 12.37 12.83 13.31 13.79 14.26 14.68 15.08 15.42 15.72 15.97
    16.18 16.37 16.5 16.55 16.5 16.32 16 15.54 14.96 14.27 13.48 12.62 11.71 10.78 9.85 8.93 8.04 7.2 6.42 5.69
    5.02 4.42 3.88 3.39 2.95 2.56 2.22 1.92 1.65 1.43 1.23 1.06 0.91 0.78 0.68 0.58 0.5 0.43 0.37 0.32 0.28
    """
)

#: The things: the share of the light thrown back at ``colour.WAVELENGTHS_NM``, the fields
#: red (15), green (14), blue (13), yellow (16), orange (7), purple (10) and white (19) of
#: the ColorChecker, measured by Ohta (1997).
REFLECTANCE: dict[str, tuple[float, ...]] = {
    "red": _table(
        """
        0.052 0.052 0.052 0.052 0.051 0.051 0.05 0.05 0.049 0.049 0.049 0.049 0.049 0.049 0.049 0.048 0.048
        0.047 0.047 0.046 0.045 0.045 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.044 0.045 0.046
        0.047 0.048 0.05 0.053 0.057 0.063 0.072 0.086 0.109 0.143 0.192 0.256 0.332 0.413 0.486 0.55 0.598
        0.631 0.654 0.672 0.686 0.694 0.7 0.704 0.707 0.712 0.718 0.721 0.724 0.727 0.729 0.73 0.73 0.729 0.727
        0.728 0.729 0.729 0.727 0.723 0.721 0.724 0.728 0.727 0.702 0.68 0.664
        """
    ),
    "green": _table(
        """
        0.055 0.056 0.057 0.058 0.058 0.058 0.059 0.059 0.059 0.06 0.062 0.063 0.065 0.067 0.07 0.074 0.078
        0.084 0.091 0.101 0.113 0.125 0.14 0.157 0.18 0.208 0.244 0.286 0.324 0.351 0.363 0.363 0.355 0.342
        0.323 0.303 0.281 0.26 0.238 0.217 0.196 0.177 0.158 0.14 0.124 0.111 0.101 0.094 0.089 0.086 0.084
        0.082 0.08 0.078 0.077 0.076 0.075 0.075 0.075 0.077 0.078 0.08 0.082 0.085 0.088 0.089 0.089 0.09 0.09
        0.09 0.089 0.092 0.094 0.097 0.102 0.106 0.11 0.111 0.112 0.112 0.112
        """
    ),
    "blue": _table(
        """
        0.069 0.081 0.096 0.114 0.136 0.156 0.175 0.193 0.208 0.224 0.244 0.265 0.29 0.316 0.335 0.342 0.338
        0.324 0.302 0.273 0.239 0.205 0.172 0.144 0.12 0.101 0.086 0.074 0.066 0.059 0.054 0.051 0.048 0.046
        0.045 0.044 0.043 0.042 0.041 0.041 0.04 0.04 0.04 0.04 0.039 0.039 0.04 0.04 0.04 0.04 0.041 0.041
        0.042 0.042 0.042 0.043 0.043 0.043 0.044 0.044 0.044 0.044 0.045 0.046 0.048 0.05 0.051 0.053 0.056
        0.06 0.064 0.07 0.079 0.091 0.104 0.12 0.138 0.154 0.168 0.186 0.204
        """
    ),
    "yellow": _table(
        """
        0.054 0.053 0.054 0.053 0.053 0.053 0.053 0.052 0.052 0.052 0.053 0.053 0.053 0.054 0.055 0.056 0.059
        0.065 0.075 0.093 0.121 0.157 0.202 0.252 0.303 0.351 0.394 0.436 0.475 0.512 0.544 0.572 0.597 0.615
        0.63 0.645 0.66 0.673 0.686 0.698 0.708 0.718 0.726 0.732 0.737 0.742 0.746 0.749 0.753 0.757 0.761
        0.765 0.768 0.772 0.777 0.779 0.78 0.78 0.781 0.782 0.785 0.785 0.787 0.789 0.792 0.792 0.793 0.792 0.79
        0.792 0.792 0.79 0.787 0.782 0.778 0.78 0.782 0.781 0.752 0.728 0.71
        """
    ),
    "orange": _table(
        """
        0.053 0.054 0.054 0.054 0.054 0.054 0.053 0.053 0.052 0.052 0.052 0.052 0.052 0.052 0.052 0.052 0.052
        0.052 0.053 0.054 0.055 0.056 0.057 0.059 0.061 0.064 0.068 0.076 0.086 0.101 0.12 0.143 0.17 0.198
        0.228 0.26 0.297 0.338 0.38 0.418 0.452 0.481 0.503 0.52 0.532 0.543 0.552 0.56 0.566 0.572 0.578 0.583
        0.587 0.593 0.599 0.602 0.604 0.606 0.608 0.611 0.615 0.619 0.622 0.625 0.628 0.63 0.633 0.633 0.633
        0.636 0.637 0.639 0.638 0.633 0.633 0.636 0.641 0.639 0.616 0.598 0.582
        """
    ),
    "purple": _table(
        """
        0.101 0.115 0.135 0.157 0.177 0.191 0.199 0.203 0.206 0.198 0.19 0.179 0.168 0.156 0.144 0.132 0.12 0.11
        0.101 0.093 0.086 0.08 0.075 0.07 0.067 0.063 0.061 0.059 0.058 0.056 0.054 0.053 0.052 0.052 0.053
        0.054 0.055 0.055 0.054 0.053 0.052 0.052 0.053 0.055 0.059 0.065 0.074 0.086 0.099 0.113 0.126 0.138
        0.149 0.161 0.172 0.182 0.193 0.205 0.217 0.232 0.248 0.266 0.282 0.301 0.319 0.338 0.355 0.371 0.388
        0.406 0.422 0.436 0.451 0.46 0.471 0.481 0.492 0.495 0.482 0.471 0.467
        """
    ),
    "white": _table(
        """
        0.153 0.189 0.245 0.319 0.409 0.536 0.671 0.772 0.84 0.868 0.878 0.882 0.883 0.885 0.886 0.886 0.887
        0.888 0.888 0.888 0.888 0.888 0.888 0.888 0.887 0.887 0.887 0.887 0.887 0.887 0.887 0.887 0.887 0.886
        0.886 0.887 0.887 0.887 0.888 0.888 0.887 0.886 0.886 0.886 0.887 0.888 0.889 0.89 0.891 0.891 0.891
        0.891 0.89 0.889 0.889 0.889 0.889 0.889 0.888 0.888 0.888 0.888 0.888 0.888 0.888 0.887 0.886 0.886
        0.886 0.885 0.885 0.885 0.884 0.884 0.883 0.882 0.882 0.881 0.88 0.88 0.879
        """
    ),
}
#: The things that have a colour by day: all but the white cloth.
COLOURED: tuple[str, ...] = tuple(name for name in REFLECTANCE if name != "white")


@dataclass(frozen=True)
class Look:
    lamp: Lamp = "sodium"
    #: The visitor's own lamp: the middle of its band and its width, nm.
    centre_nm: float = 589.0
    width_nm: float = 1.0
    #: The thing whose light is followed.
    thing: str = "red"

    def __post_init__(self) -> None:
        if self.lamp not in LAMPS:
            raise ValueError("no such lamp")
        if not CENTRE_FROM_NM <= self.centre_nm <= CENTRE_TO_NM:
            raise ValueError(f"the band's middle is at {CENTRE_FROM_NM:g} to {CENTRE_TO_NM:g} nm")
        if not WIDTH_FROM_NM <= self.width_nm <= WIDTH_TO_NM:
            raise ValueError(f"the band is {WIDTH_FROM_NM:g} to {WIDTH_TO_NM:g} nm wide")
        if self.thing not in REFLECTANCE:
            raise ValueError("no such thing")


def reflectance(thing: str, nm: float) -> float:
    """The share of light at ``nm`` that ``thing`` throws back, straight between the table's steps."""
    table = REFLECTANCE[thing]
    first, last = colour.WAVELENGTHS_NM[0], colour.WAVELENGTHS_NM[-1]
    if not first <= nm <= last:
        raise ValueError(f"the things were measured from {first} to {last} nm")
    pos = (nm - first) / colour.STEP_NM
    k = min(int(pos), len(table) - 2)
    return table[k] + (pos - k) * (table[k + 1] - table[k])


def _sums(light: Sequence[tuple[float, float]]) -> tuple[float, float, float]:
    x = y = z = 0.0
    for nm, strength in light:
        mx, my, mz = colour.matching(nm)
        x += strength * mx
        y += strength * my
        z += strength * mz
    return x, y, z


def twin_lines() -> tuple[tuple[float, float], ...]:
    """The green line at strength 1 and the red one so strong that the mixture's ``x`` is
    the sodium lamp's: ``q = (x·s_g - x̄_g)/(x̄_r - x·s_r)``, ``s = x̄ + ȳ + z̄``."""
    x, y, z = _sums(SODIUM_LINES)
    target = x / (x + y + z)
    green, red = colour.matching(TWIN_GREEN_NM), colour.matching(TWIN_RED_NM)
    q = (target * sum(green) - green[0]) / (red[0] - target * sum(red))
    return (TWIN_GREEN_NM, 1.0), (TWIN_RED_NM, q)


def lines(look: Look) -> tuple[tuple[float, float], ...]:
    """The lamp's light: each wavelength, nm, with its strength."""
    if look.lamp == "sodium":
        return SODIUM_LINES
    if look.lamp == "twin":
        return twin_lines()
    if look.lamp == "own":
        start, step = look.centre_nm - look.width_nm / 2, look.width_nm / BAND_STEPS
        return tuple((start + (k + 0.5) * step, 1.0) for k in range(BAND_STEPS))
    power = {"day": DAYLIGHT, "led": WHITE_LED}.get(look.lamp) or colour.lamp(CANDLE_K)
    return tuple((float(nm), p) for nm, p in zip(colour.WAVELENGTHS_NM, power, strict=True))


def tristimulus_of(light: Sequence[tuple[float, float]], thing: str) -> tuple[float, float, float]:
    """``X, Y, Z`` of ``light`` after ``thing`` has thrown it back."""
    return _sums([(nm, strength * reflectance(thing, nm)) for nm, strength in light])


def _bent(t: float) -> float:
    """CIELAB's ``f``: the cube root, straight near naught."""
    return t ** (1 / 3) if t > LAB_DELTA**3 else t / (3 * LAB_DELTA**2) + 4 / 29


@dataclass(frozen=True)
class Seen:
    #: Y/Yn: the share of the lamp's light it throws back, as bright as the eye sees it.
    bright: float
    #: L*, 0 black to 100 white, and C*, 0 for grey.
    lightness: float
    chroma: float


def seen(light: Sequence[tuple[float, float]], thing: str) -> Seen:
    """``thing`` in CIELAB, the lamp's own light as white."""
    white = _sums(light)
    x, y, z = (part / whole for part, whole in zip(tristimulus_of(light, thing), white, strict=True))
    fx, fy, fz = _bent(x), _bent(y), _bent(z)
    return Seen(bright=y, lightness=116 * fy - 16, chroma=math.hypot(500 * (fx - fy), 200 * (fy - fz)))


def _mean_chroma(light: Sequence[tuple[float, float]]) -> float:
    return sum(seen(light, thing).chroma for thing in COLOURED) / len(COLOURED)


def colour_left(light: Sequence[tuple[float, float]]) -> float:
    """The six coloured things' mean ``C*`` in this light, over their mean in daylight."""
    return _mean_chroma(light) / _mean_chroma(lines(Look("day")))


def screen(light: Sequence[tuple[float, float]], thing: str, eye: Eye) -> tuple[float, float, float]:
    """``thing`` on the screen, 0 to 1 and encoded: with the lamp's colour over it
    (``camera``), or with the lamp's light drawn white (``used``)."""
    white, there = _sums(light), tristimulus_of(light, thing)
    if eye == "used":
        r, g, b = colour.linear_rgb([w * part / whole for w, part, whole in zip(WHITE, there, white, strict=True)])
    else:
        # One exposure for the whole picture: a white thing's strongest channel is full.
        top = max(colour.linear_rgb(white))
        r, g, b = (channel / top for channel in colour.linear_rgb(there))
    return colour.on_screen((r, g, b))


@dataclass(frozen=True)
class SodiumFigures:
    #: How much of daylight's colour the six things keep, on average.
    colour_left: float
    #: The red shirt, the green shirt and the thing followed.
    red: Seen
    green: Seen
    thing: Seen
    #: The lamp's own colour in the CIE's chart.
    lamp_x: float
    lamp_y: float


def figures(look: Look) -> SodiumFigures:
    """The page's numbers for ``look``."""
    light = lines(look)
    x, y, z = _sums(light)
    return SodiumFigures(
        colour_left=colour_left(light),
        red=seen(light, "red"),
        green=seen(light, "green"),
        thing=seen(light, look.thing),
        lamp_x=x / (x + y + z),
        lamp_y=y / (x + y + z),
    )
