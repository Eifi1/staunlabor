"""Light past a black hole, checked: the aim that divides falling in from getting away, found from the
rays alone, and the circle at one and a half radii; the turn of a ray close to that edge and of one far
out, against two series worked out by others; and the dark disc of the two holes with a picture, reckoned
from the stars about them, against what the Event Horizon Telescope found.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import black_hole_orbits as engine

_M87 = "Event Horizon Telescope Collaboration, “First M87 Event Horizon Telescope Results. I. The Shadow of the "
_M87 += "Supermassive Black Hole”, ApJL 875 (2019), L1"
_SGRA = "Event Horizon Telescope Collaboration, “First Sagittarius A* Event Horizon Telescope Results. I. The "
_SGRA += "Shadow of the Supermassive Black Hole in the Center of the Milky Way”, ApJL 930 (2022), L12"
_BEND = "S. V. Iyer, A. O. Petters, “Light's Bending Angle due to Black Holes: From the Photon Sphere "
_BEND += "to Infinity” (2006)"
_URL_M87 = "https://doi.org/10.3847/2041-8213/ab0ec7"
_URL_SGRA = "https://doi.org/10.3847/2041-8213/ac6674"
_URL_BEND = "https://arxiv.org/abs/gr-qc/0611086"

_CAPTURE = Source(
    cite=f"{_M87}, §1",
    url=_URL_M87,
    quote="When viewed from infinity, a nonrotating Schwarzschild (1916) black hole has a photon capture radius "
    "Rc = √27 rg, where rg ≡ GM/c² is the characteristic lengthscale of a black hole.",
)
_FATES = Source(
    cite=f"{_M87}, §1",
    url=_URL_M87,
    quote="Photons approaching the black hole with an impact parameter b<Rc are captured and plunge into the black "
    "hole (Hilbert 1917); photons with b>Rc escape to infinity; photons with b=Rc are captured on an unstable "
    "circular orbit",
)
_SPHERE = Source(
    cite="Wikipedia, “Photon sphere”",
    url="https://en.wikipedia.org/wiki/Photon_sphere",
    quote="For non-rotating black holes, the photon sphere is a sphere of radius 3/2 rs.",
)
_NEAR = Source(
    cite=f"{_BEND}, eq. (25), with b′ = 1 − b_c/b and b_c = 3√3 m•",
    url=_URL_BEND,
    quote=r"\hat\alpha(b') = -\pi + \log\left[\frac{216(7-4\sqrt3)}{b'}\right] + \frac{-17+4\sqrt3+5\log["
    r"\frac{216(7-4\sqrt3)}{b'}]}{18}\,b' + \frac{-879+236\sqrt3+205\log[\frac{216(7-4\sqrt3)}{b'}]}{1296}\,(b')^2 + "
    r"\frac{-321590+90588\sqrt3+68145\log[\frac{216(7-4\sqrt3)}{b'}]}{629856}\,(b')^3 + O(b')^4",
)
_FAR = Source(
    cite=f"{_BEND}, eq. (23), with b′ = 1 − b_c/b and b_c = 3√3 m•",
    url=_URL_BEND,
    quote=r"\hat\alpha(b') = \frac{4}{3\sqrt3}(1-b') + \frac{5\pi}{36}(1-b')^2 + \frac{128}{243\sqrt3}(1-b')^3 + "
    r"\frac{385\pi}{5184}(1-b')^4 + \frac{3584}{10935\sqrt3}(1-b')^5 + O(1-b')^6",
)
_SHADOW = Source(
    cite=f"{_SGRA}, Table 1 (EHT Estimate; 68% credible intervals)",
    url=_URL_SGRA,
    quote="Angular shadow diameter, d_sh: 48.7 ± 7.0 µas",
)
_STARS = Source(
    cite=f"{_SGRA}, Table 1 (Previous Estimate, Stellar orbits, VLTI)",
    url=_URL_SGRA,
    quote="Black hole distance, D: 8277 ± 9 ± 33 pc … Black hole mass, M: (4.297 ± 0.013) × 10⁶ M⊙",
)
_GRAVITY = Source(
    cite=f"{_M87}, Table 1",
    url=_URL_M87,
    quote="θg = GM/Dc²: 3.8±0.4 μas … D: (16.8±0.8) Mpc … M(stars): 6.2 +1.1 −0.6 × 10⁹ M⊙",
)

_NEAR_AIM = 2.7
_FAR_AIM = 8.0
_START = engine.Setup()


def _edge() -> float:
    """The aim that divides the rays that fall in from those that get away, by halving."""
    low, high = 2.0, 3.0
    for _ in range(40):
        middle = (low + high) / 2
        if engine.figures(engine.Setup(aim=middle)).fate == "in":
            low = middle
        else:
            high = middle
    return high


def _share(aim: float) -> float:
    """``b_c/b``, with ``b_c = 3√3 GM/c²`` and lengths in ``2GM/c²``."""
    return 3 * math.sqrt(3) / 2 / aim


def _near_deg(aim: float) -> float:
    x, root = 1 - _share(aim), math.sqrt(3)
    log = math.log(216 * (7 - 4 * root) / x)
    first = (-17 + 4 * root + 5 * log) / 18 * x
    second = (-879 + 236 * root + 205 * log) / 1296 * x**2
    third = (-321590 + 90588 * root + 68145 * log) / 629856 * x**3
    return math.degrees(-math.pi + log + first + second + third)


def _far_deg(aim: float) -> float:
    y, root = _share(aim), math.sqrt(3)
    odd = 4 / (3 * root) * y + 128 / (243 * root) * y**3 + 3584 / (10935 * root) * y**5
    return math.degrees(odd + 5 * math.pi / 36 * y**2 + 385 * math.pi / 5184 * y**4)


def _setting(**changed: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ray's aim and the hole."""
    return {"aim": _START.aim, "hole": _START.hole, **changed}


CASES: tuple[Case, ...] = (
    Case(
        key="edge",
        unit="rₛ",
        # √27 GM/c², in 2GM/c².
        expected=lambda: math.sqrt(27) / 2,
        measured=_edge,
        tolerance=1e-6,
        sources=(_CAPTURE, _FATES),
        setting=_setting(aim=2.59),
    ),
    Case(
        key="circle",
        unit="rₛ",
        expected=lambda: 1.5,
        measured=lambda: min(math.hypot(x, y) for x, y in engine.ray(engine.CRITICAL).path),
        tolerance=1e-6,
        sources=(_SPHERE, _FATES),
        setting=_setting(aim=engine.CRITICAL),
    ),
    Case(
        key="near",
        unit="°",
        expected=lambda: _near_deg(_NEAR_AIM),
        measured=lambda: engine.figures(engine.Setup(aim=_NEAR_AIM)).turn_deg or 0.0,
        # The series stops after b′³; the next term is b′⁴ = 2·10⁻⁶.
        tolerance=2e-6,
        sources=(_NEAR,),
        setting=_setting(aim=_NEAR_AIM),
    ),
    Case(
        key="far",
        unit="°",
        expected=lambda: _far_deg(_FAR_AIM),
        measured=lambda: engine.figures(engine.Setup(aim=_FAR_AIM)).turn_deg or 0.0,
        # The series stops after the fifth power; the sixth of 0.325 is 0.0012.
        tolerance=0.0012,
        sources=(_FAR,),
        setting=_setting(aim=_FAR_AIM),
    ),
    Case(
        key="sgra",
        unit="µas",
        expected=lambda: 48.7,
        measured=lambda: engine.figures(engine.Setup(hole="sgra")).shadow_uas,
        # The measurement's own error, 7.0 of 48.7.
        tolerance=0.144,
        sources=(_SHADOW, _STARS),
        setting=_setting(hole="sgra"),
    ),
    Case(
        key="m87",
        unit="µas",
        # The disc is 2·√27 gravitational radii across, each seen as 3.8 µas.
        expected=lambda: 2 * math.sqrt(27) * 3.8,
        measured=lambda: engine.figures(engine.Setup(hole="m87")).shadow_uas,
        # The angle's error, 0.4 of 3.8.
        tolerance=0.105,
        sources=(_GRAVITY, _CAPTURE),
        setting=_setting(hole="m87"),
        derived=True,
    ),
)
