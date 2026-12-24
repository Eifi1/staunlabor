"""The crystal that sees double: a clear rhomb of calcite (Iceland spar) on a
printed page shows every letter twice, and as the crystal turns one image
stays and the other circles round it.

Erasmus Bartholin described it in 1669 (English Wikipedia, "Birefringence");
Christiaan Huygens explained it in his *Traité de la lumière* (1690, chapter V,
read in Silvanus P. Thompson's translation at Project Gutenberg): "objects seen
through it, especially such as are placed right against it, appear double",
the two holes "the wider apart from one another the greater the thickness of
the Crystal"; a ray falling perpendicularly on a face splits into one that goes
straight on and one at "about 6 degrees 40 minutes", and both leave parallel.

**The two indices** (:func:`indices`). Calcite is uniaxial and negative: light
whose electric field stands across the optic axis (the ordinary wave) meets
``n_o``, light with its field along the axis ``n_e < n_o``. Both from G. Ghosh's
dispersion formula (*Opt. Commun.* 163, 95, 1999) as the refractiveindex.info
database gives it ("Sellmeier-2", its coefficients for o and e, λ in µm):
``n² − 1 = C₁ + C₂λ²/(λ² − C₃) + C₄λ²/(λ² − C₅)``, 1.6583 and 1.4861 at
589.3 nm, where English Wikipedia's table has 1.658 and 1.486 at 590 nm.

**The rhomb's axis** (:func:`axis_tilt_deg`). The cleavage faces' normals stand
74°55' apart (English Wikipedia, "Calcite", after Klein and Hurlbut); the optic
axis is the three-fold axis through the blunt corner, where three obtuse angles
meet (Huygens: "the axis of the solid angle C"), so it makes the same angle
``θ`` with all three normals, and ``cos²θ = (1 + 2·cos 74°55')/3``: 44.61° from
the normal of the face the crystal lies on, 45.39° from the face itself
(Huygens: 45°20'). The faces' obtuse angle and the edges' lean follow the same
way (derived): 101°55' (Huygens 101°52'), and an edge from the blunt corner
stands 19.14° off the normal (Huygens: 70°57' from the face, 19°03').

**The wave and the ray** (:func:`wave_index`, :func:`walk_off_deg`). A wave
whose normal makes ``θ`` with the axis meets ``1/n² = cos²θ/n_o² + sin²θ/n_e²``
(Wikipedia's "Birefringence", eq. 8, the surface of the allowed wave vectors).
Its energy, the ray, runs along the normal to that surface, not along the wave
normal: ``tan(θ + ρ) = (n_o/n_e)²·tan θ``. The same ray is Huygens': the
point where the plane wave touches his flattened spheroid of semi-axes ``1/n_o``
along the axis and ``1/n_e`` across it. For a 45° cut this is Raveendran et
al.'s ``tan ρ = (n_o² − n_e²)/(n_o² + n_e²)``, 6.22° at 589 nm (arXiv:1506.08252,
§3.5). Seen through the faces at right angles, the wave normal inside is the
face's normal, so ``θ`` is the axis' tilt and the ray leans ``ρ`` = 6.24° away
from the axis: a point of the page is seen a second time ``s = d·tan ρ`` further
along the principal section, away from the blunt corner, for a crystal ``d``
thick (Raveendran et al.: "d = t tan θ"). Turned, the crystal takes that second
image round the first on a circle of radius ``s``. The split is largest where
``tan θ = n_e/n_o`` (41.87°, ``tan ρ = (n_o² − n_e²)/(2·n_o·n_e)``, 6.27°),
nothing along the axis or across it (derived).

**The polarisations** (:func:`images`). The ordinary image is polarised across
the principal section, the extraordinary along it, the line from the one to the
other. Each takes half the page's unpolarised light. A polarising filter above
passes ``cos²`` of the angle between its axis and an image's polarisation
(Malus's law, Wikipedia's "Polarizer"), so turned along the principal section
it shows only the circling image, across it only the steady one. A second
crystal splits each image again by the same law (Huygens' two pieces: two
images when their principal sections lie in one plane, otherwise four, "but
they do not appear to have all together more light than the single ray"),
and turned half round it puts the two back together.

**The page's crystal** (:class:`Crystal`): a cleavage rhomb 30 mm thick in
sodium yellow, 589.3 nm, nothing above it. Bounds: 0.5 to 100 mm, 380 to
780 nm, a cut plate's axis 0 to 90° from its normal, turns within a whole turn
either way.

**What it leaves out.** The images' depth: each is seen above the page, the
ordinary one by ``d·(1 − 1/n_o)``, the extraordinary by its own amount and
blurred by astigmatism. Light reflected at the faces (a few per cent, not the
same for both images); light that comes in slanting (the eye straight above);
absorption and flaws in the crystal; a real filter's leak; temperature.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Ghosh's coefficients (refractiveindex.info, "Sellmeier-2", λ in µm):
#: ``C₁, C₂, C₃, C₄, C₅`` for the ordinary and the extraordinary wave.
ORDINARY = (0.73358749, 0.96464345, 1.94325203e-2, 1.82831454, 120.0)
EXTRAORDINARY = (0.35859695, 0.82427830, 1.06689543e-2, 0.14429128, 120.0)
#: Sodium yellow, the page's light, and the visible range the engine takes.
SODIUM_NM = 589.3
SHORTEST_NM = 380.0
LONGEST_NM = 780.0
#: The angle between the normals of two cleavage faces (Klein and Hurlbut).
CLEAVAGE_DEG = 74 + 55 / 60
#: The page's crystal: 30 mm thick, and a cut plate's axis, 45° from its normal.
START_THICKNESS_MM = 30.0
PLATE_AXIS_DEG = 45.0
#: An image counts as seen with more than this share of the page's light, and
#: two as one where they lie closer than this, mm (rounding, not the eye).
FAINTEST = 1e-9
NEAREST_MM = 1e-6
#: The thinnest and thickest crystal, and a turn's reach either way.
THINNEST_MM = 0.5
THICKEST_MM = 100.0
WHOLE_TURN_DEG = 360.0

Cut = Literal["rhomb", "plate"]
Above = Literal["none", "filter", "crystal"]
CUTS: tuple[Cut, ...] = ("rhomb", "plate")
ABOVE: tuple[Above, ...] = ("none", "filter", "crystal")


def _turn(value: float, what: str) -> None:
    if not (math.isfinite(value) and -WHOLE_TURN_DEG <= value <= WHOLE_TURN_DEG):
        raise ValueError(f"{what} is turned within a whole turn either way")


@dataclass(frozen=True)
class Crystal:
    #: d: how thick the crystal is, from the page to its top face.
    thickness_mm: float = START_THICKNESS_MM
    #: φ: the principal section's direction on the page, from the page's x.
    turn_deg: float = 0.0
    #: A cleavage rhomb, or a plate cut with its axis at ``plate_axis_deg``.
    cut: Cut = "rhomb"
    plate_axis_deg: float = PLATE_AXIS_DEG
    #: λ: the light's wavelength.
    wavelength_nm: float = SODIUM_NM
    #: What lies on the crystal: nothing, a polarising filter, a second crystal.
    above: Above = "none"
    #: α: the filter's axis on the page, from the page's x.
    filter_deg: float = 0.0
    #: The second crystal's principal section; it is cut and as thick as the first.
    second_turn_deg: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.thickness_mm) and THINNEST_MM <= self.thickness_mm <= THICKEST_MM):
            raise ValueError(f"the crystal is {THINNEST_MM:g} to {THICKEST_MM:g} mm thick")
        if self.cut not in CUTS:
            raise ValueError("the crystal is a cleavage rhomb or a cut plate")
        if not (math.isfinite(self.plate_axis_deg) and 0 <= self.plate_axis_deg <= 90):
            raise ValueError("a plate's axis stands 0 to 90° from its normal")
        _wavelength(self.wavelength_nm)
        if self.above not in ABOVE:
            raise ValueError("above the crystal lies nothing, a filter or a second crystal")
        _turn(self.turn_deg, "the crystal")
        _turn(self.filter_deg, "the filter")
        _turn(self.second_turn_deg, "the second crystal")


def _wavelength(nm: float) -> None:
    if not (math.isfinite(nm) and SHORTEST_NM <= nm <= LONGEST_NM):
        raise ValueError(f"the light is {SHORTEST_NM:g} to {LONGEST_NM:g} nm")


def _sellmeier(c: tuple[float, float, float, float, float], nm: float) -> float:
    """``n = √(1 + C₁ + C₂λ²/(λ² − C₃) + C₄λ²/(λ² − C₅))``, λ in µm."""
    l2 = (nm / 1000) ** 2
    return math.sqrt(1 + c[0] + c[1] * l2 / (l2 - c[2]) + c[3] * l2 / (l2 - c[4]))


def indices(wavelength_nm: float) -> tuple[float, float]:
    """``(n_o, n_e)`` at ``wavelength_nm``, Ghosh's dispersion formula."""
    _wavelength(wavelength_nm)
    return _sellmeier(ORDINARY, wavelength_nm), _sellmeier(EXTRAORDINARY, wavelength_nm)


def axis_tilt_deg() -> float:
    """``θ``: the optic axis' angle from a cleavage face's normal, the three
    normals ``δ`` apart round it: ``cos²θ = (1 + 2·cos δ)/3``."""
    return math.degrees(math.acos(math.sqrt((1 + 2 * math.cos(math.radians(CLEAVAGE_DEG))) / 3)))


def face_angle_deg() -> float:
    """The faces' obtuse angle ``α`` at the blunt corner, from the faces'
    inner angle ``D = 180° − δ`` along an edge: ``cos D = cos α/(1 + cos α)``."""
    inner = math.cos(math.radians(180 - CLEAVAGE_DEG))
    return math.degrees(math.acos(inner / (1 - inner)))


def edge_tilt_deg() -> float:
    """How far an edge from the blunt corner leans off the normal of the face
    it leaves: the three unit edges' box over the face's parallelogram,
    ``cos = √(1 − 3c² + 2c³)/sin α``, ``c = cos α``."""
    c = math.cos(math.radians(face_angle_deg()))
    return math.degrees(math.acos(math.sqrt(1 - 3 * c * c + 2 * c**3) / math.sqrt(1 - c * c)))


def _angle(theta_deg: float) -> float:
    if not (math.isfinite(theta_deg) and 0 <= theta_deg <= 90):
        raise ValueError("the wave meets the axis at 0 to 90°")
    return math.radians(theta_deg)


def _pair(n_o: float, n_e: float) -> None:
    if not (math.isfinite(n_o) and math.isfinite(n_e) and n_o >= 1 and n_e >= 1):
        raise ValueError("an index of refraction is 1 or more")


def wave_index(n_o: float, n_e: float, theta_deg: float) -> float:
    """``1/n² = cos²θ/n_o² + sin²θ/n_e²``: the index the extraordinary wave meets
    with its normal ``θ`` from the axis."""
    _pair(n_o, n_e)
    t = _angle(theta_deg)
    return 1 / math.sqrt(math.cos(t) ** 2 / n_o**2 + math.sin(t) ** 2 / n_e**2)


def walk_off_deg(n_o: float, n_e: float, theta_deg: float) -> float:
    """``ρ``: how far the extraordinary ray leans off its wave normal, away from
    the axis where ``n_e < n_o``: ``tan(θ + ρ) = (n_o/n_e)²·tan θ``, the normal
    to the surface of the wave vectors."""
    _pair(n_o, n_e)
    t = _angle(theta_deg)
    return math.degrees(math.atan2(math.sin(t) / n_e**2, math.cos(t) / n_o**2) - t)


def steepest(n_o: float, n_e: float) -> tuple[float, float]:
    """Where the split is largest and how large: ``tan θ = n_e/n_o``,
    ``tan ρ = (n_o² − n_e²)/(2·n_o·n_e)``."""
    _pair(n_o, n_e)
    return math.degrees(math.atan(n_e / n_o)), math.degrees(math.atan((n_o**2 - n_e**2) / (2 * n_o * n_e)))


def axis_deg(c: Crystal) -> float:
    """The axis' angle from the faces' normal: the rhomb's, or the plate's own."""
    return axis_tilt_deg() if c.cut == "rhomb" else c.plate_axis_deg


def separation_mm(c: Crystal) -> float:
    """``s = d·tan ρ``: how far the circling image stands from the steady one."""
    n_o, n_e = indices(c.wavelength_nm)
    return c.thickness_mm * math.tan(math.radians(walk_off_deg(n_o, n_e, axis_deg(c))))


@dataclass(frozen=True)
class Image:
    #: Which way it came: "o" or "e" through the crystal, a second letter through the second.
    path: str
    #: Where a point of the page is seen, from where it lies, mm.
    x_mm: float
    y_mm: float
    #: Its share of the page's light, and the direction of its electric field.
    share: float
    polarisation_deg: float


def _split(image: Image, turn_deg: float, s: float) -> tuple[Image, Image]:
    """One image through a crystal whose principal section points ``turn_deg``:
    the ordinary part across it, where it was; the extraordinary along it,
    ``s`` further on. Malus's law shares the light."""
    off = math.radians(image.polarisation_deg - turn_deg)
    t = math.radians(turn_deg)
    o = Image(image.path + "o", image.x_mm, image.y_mm, image.share * math.sin(off) ** 2, float((turn_deg + 90) % 180))
    e = Image(
        image.path + "e",
        image.x_mm + s * math.cos(t),
        image.y_mm + s * math.sin(t),
        image.share * math.cos(off) ** 2,
        float(turn_deg % 180),
    )
    return o, e


def images(c: Crystal) -> tuple[Image, ...]:
    """Every image of a point of the page, the ordinary first: two through the
    crystal, each through the filter or split again by the second crystal."""
    s = separation_mm(c)
    t = math.radians(c.turn_deg)
    first = (
        Image("o", 0.0, 0.0, 0.5, float((c.turn_deg + 90) % 180)),
        Image("e", s * math.cos(t), s * math.sin(t), 0.5, float(c.turn_deg % 180)),
    )
    if c.above == "filter":
        return tuple(
            Image(
                i.path,
                i.x_mm,
                i.y_mm,
                i.share * math.cos(math.radians(i.polarisation_deg - c.filter_deg)) ** 2,
                float(c.filter_deg % 180),
            )
            for i in first
        )
    if c.above == "crystal":
        return tuple(part for i in first for part in _split(i, c.second_turn_deg, s))
    return first


def places(found: tuple[Image, ...]) -> int:
    """How many places a point of the page is seen at: the images that lie on
    one another taken as one, those without light left out."""
    groups: list[list[float]] = []
    for i in found:
        for g in groups:
            if math.hypot(i.x_mm - g[0], i.y_mm - g[1]) <= NEAREST_MM:
                g[2] += i.share
                break
        else:
            groups.append([i.x_mm, i.y_mm, i.share])
    return sum(1 for g in groups if g[2] > FAINTEST)


@dataclass(frozen=True)
class SparFigures:
    #: n_o, n_e and their difference at the light's wavelength.
    n_o: float
    n_e: float
    birefringence: float
    #: θ: the axis from the faces' normal; n(θ): the index the second image's wave meets.
    axis_deg: float
    wave_index: float
    #: ρ and s: how far the second image's ray leans, and how far it is seen aside.
    walk_off_deg: float
    separation_mm: float
    #: Where the split would be largest, and how large.
    steepest_deg: float
    steepest_walk_off_deg: float
    #: The rhomb's obtuse angle and its edges' lean, for the drawing.
    face_angle_deg: float
    edge_tilt_deg: float
    #: Every image of a point of the page, and at how many places it is seen.
    images: tuple[Image, ...]
    places: int


def figures(c: Crystal) -> SparFigures:
    """The page's numbers for ``c``."""
    n_o, n_e = indices(c.wavelength_nm)
    theta = axis_deg(c)
    top_deg, top_rho = steepest(n_o, n_e)
    found = images(c)
    return SparFigures(
        n_o=n_o,
        n_e=n_e,
        birefringence=n_e - n_o,
        axis_deg=theta,
        wave_index=wave_index(n_o, n_e, theta),
        walk_off_deg=walk_off_deg(n_o, n_e, theta),
        separation_mm=separation_mm(c),
        steepest_deg=top_deg,
        steepest_walk_off_deg=top_rho,
        face_angle_deg=face_angle_deg(),
        edge_tilt_deg=edge_tilt_deg(),
        images=found,
        places=places(found),
    )
