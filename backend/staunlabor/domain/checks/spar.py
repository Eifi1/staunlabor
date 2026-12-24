"""The crystal that sees double, checked: calcite's two indices at 590 nm from
Ghosh's dispersion formula, against English Wikipedia's table; the rhomb's optic
axis from the cleavage angle, against Huygens' 45°20' from the face; a plate cut
at 45°, against Raveendran et al.'s 6.22°; the rhomb's perpendicular ray,
against Huygens' "about 6 degrees 40 minutes"; how far the page's crystal
shows the second image, by Huygens' construction worked by hand (derived); and
two crystals turned 45° apart, against Huygens' four images and Malus's law.

The task's references were written from memory. Bartholin (1669) was not read:
Wikipedia's "Birefringence" and "Rasmus Bartholin" date him, Huygens quotes his
101° for the faces' obtuse angle. Huygens' *Treatise on Light* (1690) was read
in Silvanus P. Thompson's translation at Project Gutenberg; Hecht was not read.
The walk-off at the rhomb's own angle is stated by no source fetched (RP
Photonics refused automated fetching), so the separation case is derived from
the k-surface and Huygens' construction, and says so. Ghosh's paper is behind a
paywall; his coefficients are read from the refractiveindex.info database,
public domain, which cites it.

There is no time loop: the page draws the browser port (``simulate/spar.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import birefringence as engine

_URL_BIREF = "https://en.wikipedia.org/wiki/Birefringence"
_URL_CALCITE = "https://en.wikipedia.org/wiki/Calcite"
_URL_HUYGENS = "https://www.gutenberg.org/ebooks/14725"
_CITE_HUYGENS = "C. Huygens, Treatise on Light (1690), tr. S. P. Thompson (1912), Project Gutenberg eBook #14725"
_URL_DB = "https://github.com/polyanskiy/refractiveindex.info-database/blob/master/database"
_CITE_DB = "refractiveindex.info database (M. N. Polyanskiy), CaCO3"

_TABLE = Source(
    cite="Wikipedia, “Birefringence”, §Double refraction, table “Uniaxial crystals, at 590 nm”",
    url=_URL_BIREF,
    quote="Uniaxial crystals, at 590 nm … Material | Crystal system | no | ne | Δn … calcite CaCO3 | Trigonal | 1.658 "
    "| 1.486 | −0.172",
)
_CALCITE = Source(
    cite="Wikipedia, “Calcite”, §Optical",
    url=_URL_CALCITE,
    quote="At a wavelength of about 590 nm, calcite has ordinary and extraordinary refractive indices of 1.658 and "
    "1.486, respectively.",
)
_GHOSH_O = Source(
    cite=f"{_CITE_DB}, Ghosh-o.yml, after G. Ghosh, Opt. Commun. 163, 95–102 (1999)",
    url=f"{_URL_DB}/data/main/CaCO3/nk/Ghosh-o.yml",
    quote="Ordinary ray (o). Room temperature. … type: formula 2 … wavelength_range: 0.204 2.172 … coefficients: "
    "0.73358749 0.96464345 1.94325203e-2 1.82831454 120",
)
_GHOSH_E = Source(
    cite=f"{_CITE_DB}, Ghosh-e.yml, after G. Ghosh, Opt. Commun. 163, 95–102 (1999)",
    url=f"{_URL_DB}/data/main/CaCO3/nk/Ghosh-e.yml",
    quote="Extraordinary ray (e). Room temperature … type: formula 2 … wavelength_range: 0.204 2.172 … "
    "coefficients: 0.35859695 0.82427830 1.06689543e-2 0.14429128 120",
)
_FORMULA_2 = Source(
    cite="refractiveindex.info database, “Dispersion formulas”, 2: Sellmeier-2",
    url=f"{_URL_DB}/doc/Dispersion%20formulas.pdf",
    quote="2: Sellmeier-2 n² − 1 = C1 + C2λ²/(λ² − C3) + C4λ²/(λ² − C5) + C6λ²/(λ² − C7) + …",
)
_CLEAVAGE = Source(
    cite="Wikipedia, “Calcite”, infobox, after Klein and Hurlbut, Manual of Mineralogy (1993), 405",
    url=_URL_CALCITE,
    quote="Cleavage: Perfect on {101̅1} three directions with angle of 74° 55′",
)
_AXIS = Source(
    cite=f"{_CITE_HUYGENS}, ch. V, §25 and after §40",
    url=_URL_HUYGENS,
    quote="Consequently I saw that the axis of this angle, that is to say the straight line which traversed the "
    "crystal from the point C with equal inclination to the edges CF, CA, CB was the line which determined the "
    "position of the axis of all the spheroidal waves … since the planes NN and GG were equally inclined by an "
    "angle of 45 degrees 20 minutes to the axis SS. … all other sections produced by planes which might be inclined "
    "to the axis at an angle equal to 45 degrees 20 minutes. So that there are an infinitude of planes which ought "
    "to produce precisely the same refractions as the natural surfaces of the crystal",
)
_RAY = Source(
    cite=f"{_CITE_HUYGENS}, ch. V, §9",
    url=_URL_HUYGENS,
    quote="if one exposes it to the sun, so that his rays face it perpendicularly above, then the ray IK will divide "
    "itself at the point K into two, one of which will continue to go on straight by KL, and the other will separate "
    "itself along the straight line KM, which is in the plane GCFH, and which makes with KL an angle of about 6 "
    "degrees 40 minutes, tending from the side of the solid angle C; and on emerging from the other side of the "
    "Crystal it will turn again parallel to JK, along MZ.",
)
_THICK = Source(
    cite=f"{_CITE_HUYGENS}, ch. V, §9",
    url=_URL_HUYGENS,
    quote="And similarly if L be a small hole in a sheet of paper or other substance which is laid against the "
    "Crystal, it will appear when turned towards daylight as if there were two holes, which will seem the wider "
    "apart from one another the greater the thickness of the Crystal.",
)
_RAVEENDRAN = Source(
    cite="A. V. Raveendran et al., “A beam-displacement prism based, three band stellar photo-polarimeter”, "
    "IIA Technical Report (2015), arXiv:1506.08252, §3.5",
    url="https://arxiv.org/abs/1506.08252",
    quote="a beam displacement prism is cut with its optical axis making an angle of 45 degree with the incident "
    "face. … If θ is the deviation of the extraordinary beam from the ordinary beam then tan θ = (n²e − n²o)/(n²e + "
    "n²o), where ne and no are the refractive indices of the extraordinary and ordinary rays. If t is the thickness "
    "of the prism, the separation d of the two beams on emerging from it will be d = t tan θ. … Calcite is a "
    "negative crystal; at λ = 589 nm, no = 1.65835, ne − no = −0.17195, and the deviation of the extraordinary beam "
    "from the ordinary beam, θ = 6.22 degree.",
)
_K_SURFACE = Source(
    cite="Wikipedia, “Birefringence”, §Theory, eq. 8",
    url=_URL_BIREF,
    quote="In the case of a uniaxial material, choosing the optic axis to be in the z direction so that nx = ny = no "
    "and nz = ne, this expression can be factored into (kx²/no² + ky²/no² + kz²/no² − ω²/c²)(kx²/ne² + ky²/ne² + "
    "kz²/no² − ω²/c²) = 0 … The second defines a spheroid symmetric about the z axis. This solution corresponds to "
    "the so-called extraordinary rays",
)
_WAVELETS = Source(
    cite="Wikipedia, “Huygens principle of double refraction”, §Huygens's explanation of double refraction",
    url="https://en.wikipedia.org/wiki/Huygens_principle_of_double_refraction",
    quote="The two wavefronts come into contact at the points where they intersect with the optical axis. … The new "
    "wavefront for the e-ray will be tangent to the ellipsoidal wavelets. … For normal incidence, the o-ray and e-ray "
    "having the same k-vector direction. However, the Poynting vector, describing the direction of propagation of "
    "optical power, is different for the two rays. The power direction for each ray is determined by connecting "
    "the line from the imaginary source on the old wavefront to the intersection point between the new wavefront "
    "and the spherical or ellipsoidal wavefront.",
)
_SHIFT = Source(
    cite="Wikipedia, “Birefringence”, §Double refraction",
    url=_URL_BIREF,
    quote="So even in the case of normal incidence, where one would compute the angle of refraction as zero "
    "(according to Snell's law, regardless of the effective index of refraction), the energy of the extraordinary "
    "ray is propagated at an angle. If exiting the crystal through a face parallel to the incoming face, the "
    "direction of both rays will be restored, but leaving a shift between the two beams.",
)
_PAIR = Source(
    cite=f"{_CITE_HUYGENS}, ch. V, after §41",
    url=_URL_HUYGENS,
    quote="But in all the infinite other positions, besides those which I have just stated, the rays DG, CE, divide "
    "themselves anew each one into two, by refraction in the lower crystal so that from the single ray AB there are "
    "four, sometimes of equal brightness, sometimes some much less bright than others, according to the varying "
    "agreement in the positions of the crystals: but they do not appear to have all together more light than the "
    "single ray AB.",
)
_MALUS = Source(
    cite="Wikipedia, “Polarizer”, §Malus's law and other properties",
    url="https://en.wikipedia.org/wiki/Polarizer",
    quote="I = I0 cos² θi, where I0 is the initial intensity and θi is the angle between the light's initial "
    "polarization direction and the axis of the polarizer. A beam of unpolarized light can be thought of as "
    "containing a uniform mixture of linear polarizations at all possible angles. Since the average value of cos² θ "
    "is 1/2, the transmission coefficient becomes I/I0 = 1/2.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_O = (0.73358749, 0.96464345, 1.94325203e-2, 1.82831454, 120.0)
_E = (0.35859695, 0.82427830, 1.06689543e-2, 0.14429128, 120.0)
_SODIUM = 589.3
#: The page's crystal: a cleavage rhomb 30 mm thick.
_THICK_MM = 30.0


def _n(c: tuple[float, ...], nm: float) -> float:
    """The source's Sellmeier-2, λ in µm."""
    lam = nm / 1000
    return math.sqrt(1 + c[0] + c[1] * lam**2 / (lam**2 - c[2]) + c[3] * lam**2 / (lam**2 - c[4]))


def _axis_from_normal() -> float:
    """The optic axis' angle from a face's normal, worked from the three normals
    74°55' apart: their unit vectors ``(sin θ cos k·120°, sin θ sin k·120°, cos θ)``
    have the dot product ``cos²θ − ½ sin²θ``, searched by halving."""
    target = math.cos(math.radians(74 + 55 / 60))
    lo, hi = 0.0, math.pi / 2
    for _ in range(200):
        mid = (lo + hi) / 2
        dot = math.cos(mid) ** 2 - 0.5 * math.sin(mid) ** 2
        lo, hi = (mid, hi) if dot > target else (lo, mid)
    return math.degrees((lo + hi) / 2)


def _huygens_lean(nm: float) -> float:
    """Huygens' construction: the wavelet a spheroid with the semi-axis ``1/n_o``
    along the axis and ``1/n_e`` across it, the plane wave parallel to the face;
    the ray runs to the point where that plane touches the wavelet, the point of
    the ellipse farthest along the face's normal, where its height stops
    growing, found by halving. Returns the ray's lean off the normal, radians."""
    a, b = 1 / _n(_O, nm), 1 / _n(_E, nm)
    tilt = math.radians(_axis_from_normal())

    def point(t: float) -> tuple[float, float]:
        # A point of the ellipse in the axis' frame, turned into the face's: (across, up).
        along, across = a * math.cos(t), b * math.sin(t)
        return (along * math.sin(tilt) + across * math.cos(tilt), along * math.cos(tilt) - across * math.sin(tilt))

    def rise(t: float) -> float:
        # How the height changes along the ellipse: up at −90°, down at 0°.
        return -a * math.sin(t) * math.cos(tilt) - b * math.cos(t) * math.sin(tilt)

    lo, hi = -math.pi / 2, 0.0
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if rise(mid) > 0 else (lo, mid)
    x, z = point((lo + hi) / 2)
    return math.atan2(abs(x), z)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's rhomb, 30 mm thick, in
    sodium yellow, turned to the page's x, nothing above it, and what the case
    changes."""
    out: dict[str, float | str] = {
        "thickness_mm": _THICK_MM,
        "turn_deg": 0.0,
        "cut": "rhomb",
        "plate_axis_deg": 45.0,
        "wavelength_nm": _SODIUM,
        "above": "none",
        "filter_deg": 0.0,
        "second_turn_deg": 0.0,
    }
    out.update(values)
    return out


def _raveendran() -> float:
    """``tan θ = (n_e² − n_o²)/(n_e² + n_o²)`` with the report's indices, in degrees."""
    n_o = 1.65835
    n_e = n_o - 0.17195
    return math.degrees(math.atan(abs(n_e**2 - n_o**2) / (n_e**2 + n_o**2)))


CASES: tuple[Case, ...] = (
    Case(
        key="birefringence",
        unit="",
        # The table's ne − no at 590 nm, −0.172; Ghosh's formula gives −0.17219.
        expected=lambda: -0.172,
        measured=lambda: engine.figures(engine.Crystal(wavelength_nm=590.0)).birefringence,
        # The table rounds to the third decimal: half a unit of it, 0.0005 in 0.172.
        tolerance=0.003,
        sources=(_TABLE, _CALCITE, _GHOSH_O, _GHOSH_E, _FORMULA_2),
        setting=_setting(wavelength_nm=590.0),
    ),
    Case(
        key="axis",
        unit="°",
        # 90° − 45°20' = 44°40', 44.667°, from the face's normal; the cleavage angle gives 44.609°.
        expected=lambda: 90 - (45 + 20 / 60),
        measured=lambda: engine.figures(engine.Crystal()).axis_deg,
        # Huygens measured his angles to a few minutes: his faces' 101°52' against 101°55'.
        tolerance=0.005,
        sources=(_AXIS, _CLEAVAGE),
        setting=_setting(),
    ),
    Case(
        key="displacer",
        unit="°",
        # atan((1.65835² − 1.48640²)/(1.65835² + 1.48640²)) = 6.2224°: the report's 6.22.
        expected=_raveendran,
        measured=lambda: engine.figures(engine.Crystal(cut="plate", plate_axis_deg=45.0)).walk_off_deg,
        # The report's indices (Levi 1980) and Ghosh's differ in the fourth decimal.
        tolerance=0.005,
        sources=(_RAVEENDRAN, _GHOSH_O, _GHOSH_E),
        setting=_setting(cut="plate", plate_axis_deg=45.0),
    ),
    Case(
        key="huygens",
        unit="°",
        # "about 6 degrees 40 minutes", 6.667°; the rhomb's ray leans 6.241°.
        expected=lambda: 6 + 40 / 60,
        measured=lambda: engine.figures(engine.Crystal()).walk_off_deg,
        # A measurement of 1690, "about": allowed a tenth.
        tolerance=0.1,
        sources=(_RAY, _AXIS),
        setting=_setting(),
    ),
    Case(
        key="separation",
        unit="mm",
        # 30 mm · tan 6.241° = 3.281 mm, the ray found by Huygens' construction.
        expected=lambda: _THICK_MM * math.tan(_huygens_lean(_SODIUM)),
        measured=lambda: engine.figures(engine.Crystal()).separation_mm,
        # The touching point refined to the last bits.
        tolerance=1e-9,
        sources=(_WAVELETS, _K_SURFACE, _SHIFT, _THICK, _CLEAVAGE, _GHOSH_O, _GHOSH_E),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="pair",
        unit="",
        # Half the light in each image of the first crystal, cos² 45° of each through the second: a quarter.
        expected=lambda: 0.5 * math.cos(math.radians(45)) ** 2,
        measured=lambda: min(
            i.share for i in engine.figures(engine.Crystal(above="crystal", second_turn_deg=45.0)).images
        ),
        tolerance=1e-12,
        sources=(_PAIR, _MALUS),
        setting=_setting(above="crystal", second_turn_deg=45.0),
    ),
)
