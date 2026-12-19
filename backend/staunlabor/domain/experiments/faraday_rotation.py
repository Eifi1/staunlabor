"""The magnet that turns light: polarised light through a column of water (or a
glass, or a garnet) inside a coil, between two polarising filters. Crossed, the
filters let nothing through; with a current in the coil the light comes through,
in white light in colours, because the coil's field turns the light's plane.

Faraday found it in 1845 (*Experimental Researches in Electricity*, Nineteenth
Series, Phil. Trans. R. Soc. Lond. 136, 1, 1846): with the analyser set to
darkness, "immediately the image of the lamp-flame became visible" when the
magnet was on (§2152), and the same with distilled water in a helix (§2195);
turning the eye-piece put it out again, "with complementary tints" either side
(§2154); a current reversed turned the light the other way (§2198), "in the
same direction as that in which the current is passing" (§2199).

**The turn** (:func:`rotation_rad`). The plane of a ray along the field turns by
``β = V·B·d`` (Wikipedia, "Faraday effect"; Vojna et al., *Appl. Sci.* 9, 3160,
2019, "θ = VBL"), in proportion to the field and to the length (Faraday §2163,
§2164, §2201). The field varies along the coil's axis, so the turn is ``V`` times
the field summed over the sample, ``β = V·∫B dz``. Reflected back through the
sample, the turn doubles (Wikipedia, "Faraday effect"): its sense goes with the
field, not with the ray (:func:`round_trip_rad`).

**The coil's field** (:func:`axis_field_t`, :func:`field_path_t_m`). On a finite
solenoid's axis (Wikipedia, "Solenoid", §Finite continuous solenoid),
``B(z) = (μ₀NI/2)·[(z + l/2)/(l·√(R² + (z + l/2)²)) − (z − l/2)/(l·√(R² + (z − l/2)²))]``,
which inside a long coil tends to ``μ₀NI/l``. Its integral from ``z₁`` to ``z₂``
is ``(μ₀NI/2l)·[F(z₂) − F(z₁)]``, ``F(z) = √((z + l/2)² + R²) − √((z − l/2)² + R²)``
(derived); over a sample of length ``d`` in the coil's middle,
``(μ₀NI/l)·[√(((l + d)/2)² + R²) − √(((l − d)/2)² + R²)]``, which along the whole
axis would be ``μ₀NI``, Ampère's law. The page's coil (assumed): 3000 turns over
30 cm, 2.5 cm inside radius, up to 10 A either way: 124 mT in its middle.

**The samples** (:func:`verdet_rad_t_m`). Water: Turvey (*Rev. Sci. Instrum.*
64, 1561, 1993) measured 3.98 µrad per ampere-turn round the light at
643.3 nm and 19 °C, ``V·μ₀``, so ``V`` = 3.17 rad/(T·m); his survey of earlier
measurements "showed V ∝ λ^-2.1", which the engine takes from 380 to 780 nm
(Jain et al., *Am. J. Phys.* 67, 714, 1999, found water's data "consistent
with the λ^-2 dependence"). Flint glass and heavy glass: Faraday's own
comparison (§2215, "Making water 1": flint-glass 2.8, heavy glass 6.0),
"without any pretence of offering correct numbers", applied at every wavelength
with water's dispersion. The garnet, terbium gallium garnet (TGG): Vojna et al.'s
single-transition fit (their Eq. 13, Table 2), ``|V| = F·λ₀²/(λ² − λ₀²) + G``,
``F`` = 820.3 rad/(T·m), ``G`` = −6.2 rad/(T·m), ``λ₀`` = 239.3 nm, 130.6 at
633 nm; negative, as Wikipedia gives it (≈ −134 rad/(T·m) at 632 nm): a
paramagnetic crystal turns the light against the current, where water, glass
and the diamagnetic rest turn it with it (Jain et al.: the two contributions
"have opposite signs").

**Behind the analyser** (:func:`share`). Malus's law, ``I = I₀·cos²θ``
(Wikipedia, "Polarizer"), with the light's plane turned by ``β``:
``cos²(θ − β)`` of what the first filter lets through (Jain et al., Eq. 4).

**White light** (:func:`spectrum`, :func:`seen_rgb`, :func:`brightness`). Every
wavelength turns by its own ``β``, blue more than red, so behind crossed
filters the light that comes through is coloured. The lamp is a glowing body at
3000 K, as the rainbow's, the sky's and the slits' (``colour.lamp``); the colour
is ``colour.seen`` of its spectrum times each wavelength's Malus share, its
brightness the CIE ``Y`` against the lamp through two parallel filters.

**The darkest setting** (:func:`dark_deg`, derived). With weights ``w = S·ȳ``,
``Σ w·cos²(θ − β)`` is ``½·(W + C·cos 2θ + S·sin 2θ)`` with ``C = Σ w·cos 2β``,
``S = Σ w·sin 2β``: least where ``2θ = atan2(S, C) + 180°``. For one colour that
is ``90° + β``; in white light a coloured remnant is left, Faraday's
complementary tints.

**The two circular waves** (:func:`index_difference`). ``β = π·Δn·d/λ`` (Jain et
al.): left and right circular light differ in their index by ``Δn``.

**What it leaves out.** Real filters: ideal sheets, so crossed means dark (a
Polaroid pair passes 0.12 %, the polarizer page). An iron core (Faraday's helices
were "very feeble" without one, §2170). The coil's heat and the water's warming
(water's ``V`` falls 1.5·10⁻⁴ a kelvin, Turvey after Rodger and Watson). The
sample off the coil's middle (Faraday found no difference inside the helix,
§2202) and the field off its axis. Absorption, strain in the glass (Faraday
§2214), light reflected inside, natural optical activity (no sugar).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.colour import (
    WAVELENGTHS_NM,
    lamp,
    linear_rgb,
    matching,
    seen,
    tristimulus,
)

#: The magnetic constant (CODATA 2022), N/A², as ``beam.py`` takes it.
MU0 = 1.25663706127e-6

#: The page's coil (assumed): its turns, its length and inside radius, m.
COIL_TURNS = 3000
COIL_LENGTH_M = 0.30
COIL_RADIUS_M = 0.025
#: The most current the engine takes either way, A; the page's slider goes to 10.
MOST_CURRENT_A = 100.0

#: Water (Turvey 1993): the turn per ampere-turn round the light, rad/A, at his
#: wavelength, nm, and the power of the wavelength it falls with.
WATER_RAD_A = 3.98e-6
WATER_NM = 643.3
WATER_POWER = 2.1
#: Faraday's comparison (§2215), water 1: the glasses' turn against water's.
GLASS_RATIOS: dict[str, float] = {"water": 1.0, "flint": 2.8, "heavy": 6.0}
#: Terbium gallium garnet (Vojna et al. 2019, Table 2): F and G, rad/(T·m), and λ₀, nm.
GARNET_F = 820.3
GARNET_G = -6.2
GARNET_NM = 239.3

SAMPLES = ("water", "flint", "heavy", "garnet")
LIGHTS = ("white", "line")
#: The wavelengths a line may have, nm: the colour table's visible range.
LOWEST_NM = 380.0
HIGHEST_NM = 780.0
#: The lamp's temperature, K, as the other light exhibits'.
LAMP_K = 3000.0
#: The three colours the figures give the turn at in white light, nm.
BLUE_NM = 450.0
GREEN_NM = 550.0
RED_NM = 650.0

#: The page's start: water filling the coil, crossed filters, white light;
#: the current set to 10 A but switched off.
START_CURRENT_A = 10.0
START_ON = False


@dataclass(frozen=True)
class Setup:
    #: What is in the coil: water, flint glass, heavy glass or the garnet.
    sample: str = "water"
    #: d: the sample's length, in the coil's middle.
    length_m: float = 0.30
    #: I: the current in the coil; negative, the other way round.
    current_a: float = 0.0
    #: θ: the analyser's axis against the first filter's.
    analyser_deg: float = 90.0
    #: White light from the lamp, or a single colour, a line at ``nm``.
    light: str = "white"
    nm: float = 589.0
    #: 1, or 2 with a mirror behind the coil: there and back.
    passes: int = 1

    def __post_init__(self) -> None:
        if self.sample not in SAMPLES:
            raise ValueError("the coil holds water, flint glass, heavy glass or the garnet")
        if not (math.isfinite(self.length_m) and 0.001 <= self.length_m <= COIL_LENGTH_M):
            raise ValueError(f"the sample is 1 mm to {COIL_LENGTH_M * 100:g} cm long, inside the coil")
        if not (math.isfinite(self.current_a) and abs(self.current_a) <= MOST_CURRENT_A):
            raise ValueError(f"the current is at most {MOST_CURRENT_A:g} A either way")
        if not (math.isfinite(self.analyser_deg) and abs(self.analyser_deg) <= 360):
            raise ValueError("the analyser turns by at most a whole turn either way")
        if self.light not in LIGHTS:
            raise ValueError("the light is white or a single line")
        _wavelength(self.nm)
        if isinstance(self.passes, bool) or self.passes not in (1, 2):
            raise ValueError("the light passes the coil once, or there and back")


def _wavelength(nm: float) -> None:
    if not (math.isfinite(nm) and LOWEST_NM <= nm <= HIGHEST_NM):
        raise ValueError(f"a wavelength is {LOWEST_NM:g} to {HIGHEST_NM:g} nm")


def verdet_rad_t_m(sample: str, nm: float) -> float:
    """``V`` of ``sample`` at ``nm``, rad/(T·m): positive turns the light the
    way the current goes round it. Water by Turvey's 3.98 µrad/A and ``λ^-2.1``,
    the glasses by Faraday's ratios to it, the garnet by Vojna et al.'s fit,
    negative."""
    _wavelength(nm)
    if sample == "garnet":
        return -(GARNET_F * GARNET_NM**2 / (nm**2 - GARNET_NM**2) + GARNET_G)
    if sample not in GLASS_RATIOS:
        raise ValueError("the coil holds water, flint glass, heavy glass or the garnet")
    return GLASS_RATIOS[sample] * WATER_RAD_A / MU0 * (WATER_NM / nm) ** WATER_POWER


def axis_field_t(current_a: float, z_m: float) -> float:
    """``B(z)`` on the coil's axis, ``z`` from its middle."""
    n_i = MU0 * COIL_TURNS * current_a
    a, b, r2 = z_m + COIL_LENGTH_M / 2, z_m - COIL_LENGTH_M / 2, COIL_RADIUS_M**2
    return n_i / 2 * (a / (COIL_LENGTH_M * math.sqrt(r2 + a * a)) - b / (COIL_LENGTH_M * math.sqrt(r2 + b * b)))


def _f(z_m: float) -> float:
    """``F(z) = √((z + l/2)² + R²) − √((z − l/2)² + R²)``: ``B``'s antiderivative over ``μ₀NI/2l``."""
    r2 = COIL_RADIUS_M**2
    return math.sqrt((z_m + COIL_LENGTH_M / 2) ** 2 + r2) - math.sqrt((z_m - COIL_LENGTH_M / 2) ** 2 + r2)


def field_path_t_m(current_a: float, from_m: float, to_m: float) -> float:
    """``∫B dz`` along the axis from ``from_m`` to ``to_m``, T·m."""
    return MU0 * COIL_TURNS * current_a / (2 * COIL_LENGTH_M) * (_f(to_m) - _f(from_m))


def field_integral_t_m(current_a: float, length_m: float) -> float:
    """``∫B dz`` over a sample of ``length_m`` in the coil's middle."""
    return field_path_t_m(current_a, -length_m / 2, length_m / 2)


def round_trip_rad(faraday_rad: float, natural_rad: float) -> float:
    """The turn after there and back, against the first filter: Faraday's turn
    keeps its sense with the field, so the way back adds it again; a natural
    turn (a sugar's) keeps its sense with the ray, so the way back undoes it."""
    there = faraday_rad + natural_rad
    back = faraday_rad - natural_rad
    return there + back


def rotation_rad(setup: Setup, nm: float) -> float:
    """``β = V·∫B dz`` at ``nm``, twice with the mirror."""
    once = verdet_rad_t_m(setup.sample, nm) * field_integral_t_m(setup.current_a, setup.length_m)
    return once if setup.passes == 1 else round_trip_rad(once, 0.0)


def share(analyser_deg: float, turn_rad: float) -> float:
    """Malus: ``cos²(θ − β)``, the share of the polarised light the analyser lets through."""
    return math.cos(math.radians(analyser_deg) - turn_rad) ** 2


def spectrum(setup: Setup) -> list[float]:
    """Each wavelength's share behind the analyser, at ``WAVELENGTHS_NM``."""
    return [share(setup.analyser_deg, rotation_rad(setup, nm)) for nm in WAVELENGTHS_NM]


def line_rgb(nm: float) -> tuple[float, float, float]:
    """A single colour's light as the screen's linear red, green and blue, its
    brightest channel full."""
    _wavelength(nm)
    rgb = linear_rgb(matching(nm))
    top = max(rgb)
    r, g, b = (c / top for c in rgb)
    return r, g, b


def seen_rgb(setup: Setup) -> tuple[float, float, float]:
    """The light behind the analyser as linear red, green and blue: white light
    against the lamp's own white through parallel filters, a line as its
    colour times its share."""
    if setup.light == "white":
        return seen(lamp(LAMP_K), spectrum(setup))
    s = share(setup.analyser_deg, rotation_rad(setup, setup.nm))
    r, g, b = (c * s for c in line_rgb(setup.nm))
    return r, g, b


def brightness(setup: Setup) -> float:
    """How bright the light behind the analyser is against parallel filters
    with no current: white light's ``Y``, a line's share."""
    if setup.light == "line":
        return share(setup.analyser_deg, rotation_rad(setup, setup.nm))
    source = lamp(LAMP_K)
    through = tristimulus([s * f for s, f in zip(source, spectrum(setup), strict=True)])
    return through[1] / tristimulus(source)[1]


def dark_deg(setup: Setup) -> float:
    """The analyser's angle, 0 to 180°, that lets the least light through:
    ``90° + β`` for a line; in white light where ``2θ = atan2(Σw·sin 2β, Σw·cos 2β) + 180°``,
    ``w`` the lamp times the eye's ``ȳ``."""
    if setup.light == "line":
        turned = 90 + math.degrees(rotation_rad(setup, setup.nm))
    else:
        c = s = 0.0
        for nm, power in zip(WAVELENGTHS_NM, lamp(LAMP_K), strict=True):
            w = power * matching(nm)[1]
            twice = 2 * rotation_rad(setup, nm)
            c += w * math.cos(twice)
            s += w * math.sin(twice)
        turned = (math.degrees(math.atan2(s, c)) + 180) / 2
    return turned % 180


def index_difference(setup: Setup, nm: float) -> float:
    """``Δn = β·λ/(π·d)``: how much the two circular waves' indices differ, one pass."""
    once = verdet_rad_t_m(setup.sample, nm) * field_integral_t_m(setup.current_a, setup.length_m)
    return once * nm * 1e-9 / (math.pi * setup.length_m)


def length_for_m(sample: str, nm: float, field_t: float, turn_rad: float) -> float:
    """How long a sample must be to turn the light by ``turn_rad`` in a steady
    ``field_t``: an isolator's rotator turns it by 45°."""
    if not (math.isfinite(field_t) and field_t > 0 and math.isfinite(turn_rad) and turn_rad > 0):
        raise ValueError("a field and a turn are more than naught")
    return turn_rad / (abs(verdet_rad_t_m(sample, nm)) * field_t)


@dataclass(frozen=True)
class FaradayFigures:
    #: N·I, the coil's field in its middle, a long coil's μ₀NI/l.
    ampere_turns: float
    centre_t: float
    long_t: float
    #: ∫B dz over the sample, and that over its length: the field it feels on average.
    integral_t_m: float
    mean_t: float
    #: The colour the figures are given at: the line's, or green in white light.
    shown_nm: float
    verdet: float
    rotation_deg: float
    #: The turn at blue, green and red, 450, 550 and 650 nm.
    blue_deg: float
    green_deg: float
    red_deg: float
    #: The light behind the analyser against parallel filters without current.
    brightness: float
    #: Where the analyser is darkest, and what is left there.
    dark_deg: float
    remnant: float
    #: Δn at the shown colour, one pass.
    index_difference: float
    #: The light behind the analyser as linear red, green and blue (:func:`seen_rgb`).
    rgb: tuple[float, float, float]
    #: How long this sample would have to be to turn the shown colour by 45°, an
    #: isolator's turn, in the coil's middle field; None without a current.
    isolator_m: float | None


def figures(setup: Setup) -> FaradayFigures:
    """The page's numbers for ``setup``."""
    nm = setup.nm if setup.light == "line" else GREEN_NM
    integral = field_integral_t_m(setup.current_a, setup.length_m)
    centre = axis_field_t(setup.current_a, 0.0)
    dark = dark_deg(setup)
    darkest = replace(setup, analyser_deg=dark)
    return FaradayFigures(
        ampere_turns=COIL_TURNS * setup.current_a,
        centre_t=centre,
        long_t=MU0 * COIL_TURNS * setup.current_a / COIL_LENGTH_M,
        integral_t_m=integral,
        mean_t=integral / setup.length_m,
        shown_nm=nm,
        verdet=verdet_rad_t_m(setup.sample, nm),
        rotation_deg=math.degrees(rotation_rad(setup, nm)),
        blue_deg=math.degrees(rotation_rad(setup, BLUE_NM)),
        green_deg=math.degrees(rotation_rad(setup, GREEN_NM)),
        red_deg=math.degrees(rotation_rad(setup, RED_NM)),
        brightness=brightness(setup),
        dark_deg=dark,
        remnant=brightness(darkest),
        index_difference=index_difference(setup, nm),
        rgb=seen_rgb(setup),
        isolator_m=None if setup.current_a == 0 else length_for_m(setup.sample, nm, abs(centre), math.pi / 4),
    )
