"""The ring round the Sun (the page ``halo``): six-sided crystals of ice as prisms of 60 degrees, and where in the sky each one glints.

**The light's way.** Two side faces of a six-sided crystal with one between them lean 60 degrees against each other. Light that meets the
first at ``i`` from its upright goes on inside at ``r``, ``sin i = n·sin r``, meets the second at ``60° - r`` and leaves it at ``i'``,
``sin i' = n·sin(60° - r)``: turned by ``i + i' - 60°`` (Wikipedia, "22° halo"). That is least where the way through is symmetrical, ``i =
i'``, and there it hardly changes as the crystal turns (Wikipedia, "Minimum deviation"): the light of many crystals leaves together.

**Light that runs aslant.** Where it is inclined by ``e`` to the six-sided face, the same holds seen along the crystal's axis with Bravais'
index ``n' = √(n² - sin² e)/cos e`` (Borchardt and Selmke, arXiv:1412.8033, their eq. 2), and it leaves at the same ``e``; so its angle
from its old way is ``2·asin(cos e·sin(Δ/2))``, ``Δ`` the turn seen along the axis. From ``n' = 2`` on nothing leaves the second face.

**The sky.** A crystal ``s`` degrees from the Sun is seen glinting if it turns the light by just ``s``. :func:`glints` draws crystals by
chance, tumbling freely or lying flat, and keeps each with the share of light that enters the first face and meets the second.

The index of ice at -7 °C is Warren and Brandt's (2008), every 10 nm, straight between.

**Left out**: what the faces reflect, light that takes any other way through (through the end faces, or mirrored within: rings and arcs of
their own), the Sun's width, the wobble of flat crystals, how thin a plate is, the sky's own light, and how bright the whole is. No route:
the page asks the port (``simulate/halo.ts``).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

Kind = Literal["tumbling", "flat"]

#: Between the two faces, degrees.
WEDGE_DEG = 60.0
#: The real index of ice Ih at 266 K, 400 to 700 nm in steps of 10: Warren and Brandt, J. Geophys. Res. 113, D14220 (2008).
FROM_NM = 400.0
STEP_NM = 10.0
ICE_INDEX = (
    *(1.3194, 1.3185, 1.3177, 1.3170, 1.3163, 1.3157, 1.3151, 1.3145, 1.3140, 1.3135),
    *(1.3130, 1.3126, 1.3121, 1.3117, 1.3114, 1.3110, 1.3106, 1.3103, 1.3100, 1.3097),
    *(1.3094, 1.3091, 1.3088, 1.3085, 1.3083, 1.3080, 1.3078, 1.3076, 1.3073, 1.3071),
    1.3069,
)
INCIDENCE_DEG = (0.0, 89.0)
SUN_DEG = (0.0, 70.0)
SEEN_NM = (400.0, 700.0)
#: The figures' "near the edge": within so many degrees of it.
NEAR_DEG = 3.0
#: How little further a crystal may turn the light and still count as hardly changed.
LITTLE_DEG = 1.0
#: The sums over the crystals' positions: so many tilts and turns.
TILTS = 60
TURNS = 180
MOST_GLINTS = 3000
#: So many crystals are tried at most.
MOST_TRIES = 300_000


@dataclass(frozen=True)
class Setup:
    #: How the crystals fall: tumbling freely, or flat, their six-sided faces level.
    kind: Kind = "tumbling"
    #: The angle at which the light meets the first face of the crystal in hand, from the face's upright.
    incidence_deg: float = 60.0
    sun_deg: float = 30.0
    #: The colour followed through the crystal in hand.
    nm: float = 580.0

    def __post_init__(self) -> None:
        if self.kind not in ("tumbling", "flat"):
            raise ValueError("the crystals fall tumbling or flat")
        if not INCIDENCE_DEG[0] <= self.incidence_deg <= INCIDENCE_DEG[1]:
            raise ValueError("the light meets the face at 0 to 89 degrees")
        if not SUN_DEG[0] <= self.sun_deg <= SUN_DEG[1]:
            raise ValueError("the Sun stands 0 to 70 degrees high")
        if not SEEN_NM[0] <= self.nm <= SEEN_NM[1]:
            raise ValueError("the wavelength is 400 to 700 nm")


@dataclass(frozen=True)
class HaloFigures:
    index: float
    #: How far the light is inclined to the six-sided face, and the index it meets seen along the axis.
    tilt_deg: float
    bravais: float
    #: Inside, from the uprights of the first and of the second face.
    inside_deg: float
    onward_deg: float
    #: Behind the second face; none where all the light is reflected there.
    leaves_deg: float | None
    #: How far from the Sun the crystal in hand glints.
    away_deg: float | None
    #: The share of the light entering the first face that meets the second.
    share: float
    #: From which angle on light leaves at all, and at which it is turned least; none where no light passes.
    first_deg: float | None
    steady_deg: float | None
    nearest_deg: float | None
    farthest_deg: float | None
    red_deg: float | None
    violet_deg: float | None
    #: From and to which angle the light is turned at most ``LITTLE_DEG`` more than the least.
    little_deg: tuple[float, float] | None
    #: Of all the light of this colour that such crystals send on, the share within ``NEAR_DEG`` of the edge.
    near: float | None
    #: The height of the Sun from which on flat crystals send nothing.
    highest_deg: float


@dataclass(frozen=True)
class Glint:
    #: Where it stands from the Sun, degrees: to the right and up.
    right_deg: float
    up_deg: float
    nm: float


def index_at(nm: float) -> float:
    at = (nm - FROM_NM) / STEP_NM
    k = min(int(at), len(ICE_INDEX) - 2)
    return ICE_INDEX[k] + (at - k) * (ICE_INDEX[k + 1] - ICE_INDEX[k])


def bravais(index: float, tilt_deg: float) -> float:
    tilt = math.radians(tilt_deg)
    return math.sqrt(index**2 - math.sin(tilt) ** 2) / math.cos(tilt)


def leaves(index: float, incidence_deg: float) -> float | None:
    """The angle behind the second face, seen along the axis; none where all the light is reflected there."""
    inside = math.asin(math.sin(math.radians(incidence_deg)) / index)
    sine = index * math.sin(math.radians(WEDGE_DEG) - inside)
    return math.degrees(math.asin(sine)) if sine <= 1 else None


def away(turned_deg: float, tilt_deg: float) -> float:
    """The angle between the light's old way and its new one, both inclined by ``tilt_deg``, one turned from the other about the axis."""
    return 2 * math.degrees(math.asin(math.cos(math.radians(tilt_deg)) * math.sin(math.radians(turned_deg) / 2)))


def nearest(index: float, tilt_deg: float) -> float | None:
    """The least angle from the Sun: the way through is symmetrical."""
    sine = bravais(index, tilt_deg) * math.sin(math.radians(WEDGE_DEG / 2))
    return away(2 * math.degrees(math.asin(sine)) - WEDGE_DEG, tilt_deg) if sine <= 1 else None


def _met(index: float, incidence_deg: float) -> float:
    """The share of the light entering the first face that meets the second: the six-sided cross-section is a triangle, its corners cut."""
    inside = math.asin(math.sin(math.radians(incidence_deg)) / index)
    narrower = math.cos(math.radians(WEDGE_DEG) - inside) / math.cos(inside)
    return 2 * narrower - 1 if narrower <= 1 else 2 - narrower


def _sent(index: float, tilt_deg: float, incidence_deg: float) -> tuple[float, float] | None:
    """How far from the Sun a crystal so placed glints, and how much light it sends for its size; none if nothing leaves."""
    seen = bravais(index, tilt_deg)
    out = leaves(seen, incidence_deg)
    if out is None:
        return None
    light = math.cos(math.radians(tilt_deg)) * math.cos(math.radians(incidence_deg)) * _met(seen, incidence_deg)
    return away(incidence_deg + out - WEDGE_DEG, tilt_deg), light


def _tilts(setup: Setup) -> list[float]:
    """Tumbling crystals point everywhere alike: the sine of the tilt is spread evenly."""
    if setup.kind == "flat":
        return [setup.sun_deg]
    return [math.degrees(math.asin((k + 0.5) / TILTS)) for k in range(TILTS)]


def _near(setup: Setup, index: float, edge_deg: float) -> float:
    close = total = 0.0
    for tilt in _tilts(setup):
        for k in range(TURNS):
            sent = _sent(index, tilt, (k + 0.5) * 90 / TURNS)
            if sent is not None:
                total += sent[1]
                close += sent[1] if sent[0] <= edge_deg + NEAR_DEG else 0.0
    return close / total


def _little(index: float, tilt_deg: float, steady_deg: float, edge_deg: float) -> tuple[float, float]:
    """The two angles, one the way back of the other, at which the light is turned ``LITTLE_DEG`` more than the least."""
    grazing = leaves(index, 90.0) or 0.0
    low, high = grazing, steady_deg
    for _ in range(50):
        middle = (low + high) / 2
        out = leaves(index, middle)
        if out is None or away(middle + out - WEDGE_DEG, tilt_deg) > edge_deg + LITTLE_DEG:
            low = middle
        else:
            high = middle
    return high, leaves(index, high) or 90.0


def figures(setup: Setup) -> HaloFigures:
    index = index_at(setup.nm)
    tilt = setup.sun_deg if setup.kind == "flat" else 0.0
    seen = bravais(index, tilt)
    inside = math.degrees(math.asin(math.sin(math.radians(setup.incidence_deg)) / seen))
    out = leaves(seen, setup.incidence_deg)
    edge = nearest(index, tilt)
    steady = None if edge is None else math.degrees(math.asin(seen / 2))
    grazing = leaves(seen, 90.0) if edge is not None else None
    # Tumbling, crystals so tilted that light just passes turn it furthest; flat ones where it leaves along the second face.
    farthest = 2 * math.degrees(math.asin(math.sqrt(index**2 - 1) / 2))
    if setup.kind == "flat":
        farthest = None if grazing is None else away(90 + grazing - WEDGE_DEG, tilt)
    return HaloFigures(
        index=index,
        tilt_deg=tilt,
        bravais=seen,
        inside_deg=inside,
        onward_deg=WEDGE_DEG - inside,
        leaves_deg=out,
        away_deg=None if out is None else away(setup.incidence_deg + out - WEDGE_DEG, tilt),
        share=0.0 if out is None else _met(seen, setup.incidence_deg),
        first_deg=grazing,
        steady_deg=steady,
        nearest_deg=edge,
        farthest_deg=farthest,
        red_deg=nearest(index_at(SEEN_NM[1]), tilt),
        violet_deg=nearest(index_at(SEEN_NM[0]), tilt),
        little_deg=None if edge is None or steady is None else _little(seen, tilt, steady, edge),
        near=None if edge is None else _near(setup, index, edge),
        highest_deg=math.degrees(math.acos(math.sqrt((index**2 - 1) / 3))),
    )


def place(sun_deg: float, height_deg: float, aside_deg: float) -> tuple[float, float]:
    """Where a point of the sky stands from the Sun, right and up, degrees: its angle from the Sun, in the direction it is seen in."""
    sun, height, aside = (math.radians(deg) for deg in (sun_deg, height_deg, aside_deg))
    right = math.cos(height) * math.sin(aside)
    up = math.sin(height) * math.cos(sun) - math.cos(height) * math.sin(sun) * math.cos(aside)
    ahead = math.sin(height) * math.sin(sun) + math.cos(height) * math.cos(sun) * math.cos(aside)
    far = math.hypot(right, up)
    scale = math.degrees(math.atan2(far, ahead)) / far if far > 0 else 0.0
    return right * scale, up * scale


def _mulberry(seed: int) -> Callable[[], float]:
    """The site's generator, mulberry32: numbers from 0 to 1."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 2**32

    return draw


def glints(kind: Kind, sun_deg: float, seed: int, count: int) -> list[Glint]:
    """The crystals an eye sees glinting, one by one, each in one colour drawn evenly from 400 to 700 nm."""
    setup = Setup(kind=kind, sun_deg=sun_deg)
    if not 0 <= count <= MOST_GLINTS:
        raise ValueError("at most 3000 crystals are drawn")
    found: list[Glint] = []
    draw = _mulberry(seed)
    if kind == "flat" and nearest(index_at(SEEN_NM[1]), setup.sun_deg) is None:
        return found
    for _ in range(MOST_TRIES):
        if len(found) == count:
            break
        nm = SEEN_NM[0] + draw() * (SEEN_NM[1] - SEEN_NM[0])
        tilt = math.degrees(math.asin(draw()))
        incidence, kept, way = 90 * draw(), draw(), draw()
        if kind == "flat":
            tilt = sun_deg
        sent = _sent(index_at(nm), tilt, incidence)
        if sent is None or kept >= sent[1]:
            continue
        if kind == "tumbling":
            right, up = sent[0] * math.cos(2 * math.pi * way), sent[0] * math.sin(2 * math.pi * way)
        else:
            out = leaves(bravais(index_at(nm), tilt), incidence) or 0.0
            right, up = place(sun_deg, sun_deg, (1 if way < 0.5 else -1) * (incidence + out - WEDGE_DEG))
        found.append(Glint(right, up, nm))
    return found
