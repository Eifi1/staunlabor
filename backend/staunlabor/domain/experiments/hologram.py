"""The picture one can look round: a hologram, its stripes, and what an eye sees through it.

A film 100 mm wide carries nothing but fine stripes. Lit by the laser it was made with, it shows a
small card, 80 mm behind it, and a ball, 160 mm behind it, that the card hides from an eye in front of
the middle; the eye moves aside, and the ball comes out. Neither is there.

**Taking it** (:func:`intensity`). The things' light and a plane wave of the same laser, the reference
beam, fall on the film together. It keeps only how bright it was, ``|R + O|²``, but the sum's brightness
holds the phase, as stripes. Where the thing's light arrives under ``θ_O`` and the beam under ``θ_R``,
there are ``f = |sin θ_R − sin θ_O|/λ`` stripes to the millimetre (:func:`stripes_per_mm`); for light
straight from behind that is the ``d = λ/sin θ`` of Wikipedia's "Physics of optical holography" and of
the University of Edinburgh's lecture notes (Modern Optics, topic 8). Every place of the film has light
from another direction, so its own stripes: the film stores directions, a photograph one brightness for
each place.

**Lighting it** (:func:`leaving_sin`). With the film's transmission in proportion to that brightness, the
beam alone makes three waves (Wikipedia, "General form"): itself, weakened; the things' own wave; and its
twin, the conjugate, with ``sin θ = 2 sin θ_R − sin θ_O``, which exists only while that is at most 1.
Light of another wavelength ``λ'`` leaves the same stripes at ``sin θ = sin θ_R + (λ'/λ)(sin θ_O − sin
θ_R)`` (the grating equation, derived): each colour builds its picture elsewhere, so white light smears it.

**The eye** (:func:`place_mm`). It gets, from every point of a thing, the ray that leaves the film towards
it; the place is found by halving. A point of the ball is hidden where its light met the card on the way
to that place of the film when it was taken: no stripes of it are there. A piece of the film shows what
the rays through it carry.

**Breaking it** (:func:`detail_mm`). A piece holds a point's light over a range of directions; run back
together, that light meets in a spot whose first dark place is ``λ/|sin θ₂ − sin θ₁|`` from its middle, for
a narrow piece ``λ·z/L``, the single slit's ``sin θ = λ/d`` at the distance ``z``. Derived;
the tests add the light of the film's stripes up and find it so.

**Assumed**: the sizes; a helium–neon laser, 633 nm; a pupil 4 mm wide; the things' light 0.3 and 0.2 as
strong in amplitude as the beam.

**What it leaves out.** Everything out of the plane of the drawing; the film's thickness, by which thick
holograms choose their colour; its grain, contrast and brightness; the speckle of a rough thing in laser
light; that the things would stand in a beam from nearly straight behind and shade the film; the relief
and the slit of the rainbow holograms on bank cards.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The film, mm wide, its middle at naught.
FILM_MM = 100.0
#: The card: how far behind the film, half its width, mm; its middle at naught. A thin board.
CARD_MM = 80.0
CARD_HALF_MM = 7.0
#: The ball: how far behind, its radius, mm.
BALL_MM = 160.0
BALL_HALF_MM = 4.0
#: The laser it was taken with, nm.
LASER_NM = 633.0
#: The things' light where it meets the beam's, in amplitude, the beam 1.
CARD_LIGHT = 0.3
BALL_LIGHT = 0.2
#: The eye's pupil, mm.
PUPIL_MM = 4.0
#: What the reader may set: the eye's place and distance, the piece's width, the beam's angle, the light.
#: The wavelengths' ends are white light's, too, for the smear.
EYE_MM = 150.0
AWAY_FROM_MM = 100.0
AWAY_TO_MM = 300.0
PIECE_FROM_MM = 1.0
BEAM_TO_DEG = 60.0
NM_FROM = 450.0
NM_TO = 650.0
#: How many points of a thing are looked at.
SAMPLES = 40
#: Where a ray's place is looked for, mm either side, and how often the stretch is halved.
REACH_MM = 2000.0
HALVINGS = 60

LIGHTS = ("laser", "white", "off")


@dataclass(frozen=True)
class Setup:
    #: The eye: sideways of the film's middle, and before it, mm.
    eye_mm: float = 0.0
    away_mm: float = 250.0
    #: The piece of the film left, and where its middle is, mm.
    piece_mm: float = FILM_MM
    middle_mm: float = 0.0
    #: The reference beam's angle to the film's normal, when taking and when lighting.
    beam_deg: float = 45.0
    #: What lights it: a laser of ``nm``, white light, or nothing.
    light: str = "laser"
    nm: float = LASER_NM

    def __post_init__(self) -> None:
        if not abs(self.eye_mm) <= EYE_MM:
            raise ValueError(f"the eye is at most {EYE_MM:g} mm aside")
        if not AWAY_FROM_MM <= self.away_mm <= AWAY_TO_MM:
            raise ValueError(f"the eye is {AWAY_FROM_MM:g} to {AWAY_TO_MM:g} mm from the film")
        if not PIECE_FROM_MM <= self.piece_mm <= FILM_MM:
            raise ValueError(f"the piece is {PIECE_FROM_MM:g} to {FILM_MM:g} mm wide")
        if not abs(self.middle_mm) + self.piece_mm / 2 <= FILM_MM / 2 + 1e-9:
            raise ValueError("the piece is a piece of the film")
        if not 0 <= self.beam_deg <= BEAM_TO_DEG:
            raise ValueError(f"the beam comes at 0 to {BEAM_TO_DEG:g} degrees")
        if self.light not in LIGHTS:
            raise ValueError("no such light")
        if not NM_FROM <= self.nm <= NM_TO:
            raise ValueError(f"the light has {NM_FROM:g} to {NM_TO:g} nm")


def arriving_sin(place_mm: float, from_mm: float, behind_mm: float) -> float:
    """``sin θ_O``: how steeply light from a point meets the film at ``place_mm``."""
    if not behind_mm > 0:
        raise ValueError("a thing stands behind the film")
    aside = place_mm - from_mm
    return aside / math.hypot(aside, behind_mm)


def beam_sin(beam_deg: float) -> float:
    return math.sin(math.radians(beam_deg))


def stripes_per_mm(place_mm: float, from_mm: float, behind_mm: float, beam_deg: float) -> float:
    """``|sin θ_R − sin θ_O|/λ``: the stripes a point's light draws at a place of the film."""
    return abs(beam_sin(beam_deg) - arriving_sin(place_mm, from_mm, behind_mm)) / (LASER_NM * 1e-6)


def leaving_sin(place_mm: float, from_mm: float, behind_mm: float, beam_deg: float, nm: float) -> float:
    """The sine of the direction in which light of ``nm`` leaves those stripes, for the thing's own wave.
    Beyond 1 no light leaves."""
    share = nm / LASER_NM
    # So ordered, its own light leaves exactly as it came.
    return share * arriving_sin(place_mm, from_mm, behind_mm) + (1 - share) * beam_sin(beam_deg)


def twin_deg(place_mm: float, from_mm: float, behind_mm: float, beam_deg: float, nm: float) -> float | None:
    """The twin's direction there, the stripes' other side; ``None`` where it cannot leave the film."""
    share = nm / LASER_NM
    s = (1 + share) * beam_sin(beam_deg) - share * arriving_sin(place_mm, from_mm, behind_mm)
    return math.degrees(math.asin(s)) if abs(s) <= 1 else None


def place_mm(eye_mm: float, away_mm: float, from_mm: float, behind_mm: float, beam_deg: float, nm: float) -> float:
    """The place of the film through which the eye sees a point, in light of ``nm``: the ray that leaves
    there meets the eye. The further along the film, the further along the ray arrives, so halving finds it."""
    low, high = -REACH_MM, REACH_MM
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        s = leaving_sin(middle, from_mm, behind_mm, beam_deg, nm)
        if s >= 1:
            beyond = True
        elif s <= -1:
            beyond = False
        else:
            beyond = middle + away_mm * s / math.sqrt(1 - s * s) > eye_mm
        if beyond:
            high = middle
        else:
            low = middle
    return (low + high) / 2


def deep_mm(place: float, from_mm: float, behind_mm: float, beam_deg: float, nm: float) -> float:
    """How far behind the film the point then seems: where the rays leaving round ``place`` come from,
    ``z·(λ/λ')·cos³θ'/cos³θ_O``; its own depth in its own light."""
    came = arriving_sin(place, from_mm, behind_mm)
    left = leaving_sin(place, from_mm, behind_mm, beam_deg, nm)
    if not abs(left) < 1:
        raise ValueError("no light leaves there")
    return behind_mm * LASER_NM / nm * ((1 - left * left) / (1 - came * came)) ** 1.5


def card_hides(place: float, from_mm: float) -> bool:
    """Whether the card stood between a point of the ball and this place of the film."""
    at = from_mm + (place - from_mm) * (BALL_MM - CARD_MM) / BALL_MM
    return abs(at) < CARD_HALF_MM


def intensity(place: float, beam_deg: float) -> float:
    """``|R + O|²``: the brightness the film met at a place, the beam alone 1: the beam, the light of the
    card's middle and, where the card lets it by, the ball's."""
    k = 2 * math.pi / (LASER_NM * 1e-6)
    beam = k * place * beam_sin(beam_deg)
    points = [(CARD_LIGHT, CARD_MM)] if card_hides(place, 0.0) else [(CARD_LIGHT, CARD_MM), (BALL_LIGHT, BALL_MM)]
    re, im = 1.0, 0.0
    for strong, behind in points:
        phase = k * (math.hypot(place, behind) - behind) - beam
        re += strong * math.cos(phase)
        im += strong * math.sin(phase)
    return re * re + im * im


def detail_mm(setup: Setup) -> float:
    """``λ/|sin θ₂ − sin θ₁|``: the finest the piece still tells apart on the card, from the directions its
    light holds between the piece's ends."""
    low, high = setup.middle_mm - setup.piece_mm / 2, setup.middle_mm + setup.piece_mm / 2
    return LASER_NM * 1e-6 / (arriving_sin(high, 0.0, CARD_MM) - arriving_sin(low, 0.0, CARD_MM))


@dataclass(frozen=True)
class Seen:
    #: Where on the film the thing's middle and its two edges are seen, mm.
    at_mm: float
    left_mm: float
    right_mm: float
    #: How far behind the film it seems, mm.
    deep_mm: float
    #: The share of its width seen through the piece, and the share the card hides.
    share: float
    hidden: float


def seen(setup: Setup, behind_mm: float, half_mm: float, nm: float) -> Seen:
    """The card or the ball as the eye gets it through the piece, in light of ``nm``."""

    def at(from_mm: float) -> float:
        return place_mm(setup.eye_mm, setup.away_mm, from_mm, behind_mm, setup.beam_deg, nm)

    low, high = setup.middle_mm - setup.piece_mm / 2, setup.middle_mm + setup.piece_mm / 2
    through = hidden = 0
    for i in range(SAMPLES):
        point = ((i + 0.5) / SAMPLES * 2 - 1) * half_mm
        place = at(point)
        if behind_mm > CARD_MM and card_hides(place, point):
            hidden += 1
        elif low <= place <= high:
            through += 1
    middle = at(0.0)
    return Seen(
        at_mm=middle,
        left_mm=at(-half_mm),
        right_mm=at(half_mm),
        deep_mm=deep_mm(middle, 0.0, behind_mm, setup.beam_deg, nm),
        share=through / SAMPLES,
        hidden=hidden / SAMPLES,
    )


@dataclass(frozen=True)
class HologramFigures:
    card: Seen
    ball: Seen
    #: The card's stripes where its middle is seen: to the millimetre, and from one to the next, µm
    #: (None under one to the millimetre, where the beam and the card's light run side by side).
    lines_mm: float
    spacing_um: float | None
    #: The card's stripes on the whole piece.
    stripes: float
    #: The finest the piece still tells apart on the card, and the width of film one point's light uses
    #: on its way into the pupil, mm.
    detail_mm: float
    patch_mm: float
    #: The direction the card's middle is seen in, off its own, degrees.
    turned_deg: float
    #: The twin's direction where the card is seen; None where there is none.
    twin_deg: float | None
    #: Where the straight beam that meets the eye comes through the film, and whether the piece lets it.
    beam_mm: float
    glare: bool
    #: How far apart on the film violet-blue and red show the card in white light, mm.
    smear_mm: float


def figures(setup: Setup) -> HologramFigures:
    """The page's numbers; for white light and none, those of the laser the film was taken with."""
    nm = setup.nm if setup.light == "laser" else LASER_NM
    card = seen(setup, CARD_MM, CARD_HALF_MM, nm)
    low, high = setup.middle_mm - setup.piece_mm / 2, setup.middle_mm + setup.piece_mm / 2
    lines = stripes_per_mm(card.at_mm, 0.0, CARD_MM, setup.beam_deg)
    beam = beam_sin(setup.beam_deg)
    # The turn from bright to dark along the piece: what the beam gains on the card's light, in wavelengths.
    # Where the two run side by side the stripes turn round, and both sides count.
    level = CARD_MM * math.tan(math.radians(setup.beam_deg))

    def gain(x: float) -> float:
        return (x * beam - math.hypot(x, CARD_MM)) / (LASER_NM * 1e-6)

    ends = (low, min(max(level, low), high), high)
    straight = setup.eye_mm - setup.away_mm * math.tan(math.radians(setup.beam_deg))
    left = leaving_sin(card.at_mm, 0.0, CARD_MM, setup.beam_deg, nm)
    came = arriving_sin(card.at_mm, 0.0, CARD_MM)
    ends_of_white = [
        place_mm(setup.eye_mm, setup.away_mm, 0.0, CARD_MM, setup.beam_deg, colour) for colour in (NM_FROM, NM_TO)
    ]
    return HologramFigures(
        card=card,
        ball=seen(setup, BALL_MM, BALL_HALF_MM, nm),
        lines_mm=lines,
        spacing_um=1000 / lines if lines >= 1 else None,
        stripes=abs(gain(ends[1]) - gain(ends[0])) + abs(gain(ends[2]) - gain(ends[1])),
        detail_mm=detail_mm(setup),
        patch_mm=PUPIL_MM * CARD_MM / (CARD_MM + setup.away_mm),
        turned_deg=math.degrees(math.asin(left) - math.asin(came)),
        twin_deg=twin_deg(card.at_mm, 0.0, CARD_MM, setup.beam_deg, nm),
        beam_mm=straight,
        glare=low <= straight <= high,
        smear_mm=abs(ends_of_white[1] - ends_of_white[0]),
    )
