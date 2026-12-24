"""The cup that empties itself, checked: the flow over each centimetre of rim against
two of C. J. Duthler's beakers, at 1.65 and at 1.28 K, and against what Daunt and
Mendelssohn found below 1.5 K; the speed in the film, from its thickness and the flow
(derived); the page's cup from full to empty, its way worked out strip by strip
(derived); and the same cup with friction, against the thin-film equation (derived).

The task named four Wikipedia articles and Donnelly and Barenghi's tables; all were
read, the tables in NIST's open copy. Wikipedia's formula for the film's thickness
(after K. Huang) goes with the root of the height and gives other values than the
measurement on glass the page rests on; it is not used. Duthler's thesis (Michigan State
University, 1970) was read in the copy the U.S. Atomic Energy Commission gave to
the public, at the University of North Texas. Daunt and Mendelssohn's papers of 1939
were not read; their rate is quoted from Atkins' abstract.

The law is fitted to Duthler's own beakers, so the first two cases show how well one
formula holds them, not an independent agreement. There is no route: what is measured
is the engine's :func:`figures`, which the browser port (``simulate/helium.ts``) is held to.
"""

from __future__ import annotations

from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import superfluid_film as engine

_THESIS = "https://digital.library.unt.edu/ark:/67531/metadc867958/"
_CITE = (
    "C. J. Duthler, “Dependence of the Helium II Film Transfer Rate on Pressure Head, Film Height, and Substrate”, "
    "thesis, Michigan State University (1970), "
)
_TABLES = "https://srd.nist.gov/jpcrdreprint/1.556028.pdf"
_DB = (
    "R. J. Donnelly and C. F. Barenghi, “The Observed Properties of Liquid Helium at the Saturated Vapor Pressure”, "
    "J. Phys. Chem. Ref. Data 27, 1217–1274 (1998), "
)

_WARMER = Source(
    cite=_CITE + "table B1",
    url=_THESIS,
    quote="Measured transfer rate parameters for a clean glass substrate and T = 1.65 K. … Run No. 58B, h (cm) 7.233, "
    "… σc (10⁻⁵ cm²/sec) 4.875",
)
_COLDER = Source(
    cite=_CITE + "table B2",
    url=_THESIS,
    quote="Measured transfer rate parameters for a clean glass substrate and T = 1.28 K. … Run No. 73B, h (cm) 6.894, "
    "… σc (10⁻⁵ cm²/sec) 6.254",
)
_LAW = Source(
    cite=_CITE + "eqs. 59 and 62",
    url=_THESIS,
    quote="if we make the correction, h_corr = h + 1 1/2 cm, we not only get a straight line on the log-log plot … "
    "These two results are now combined by removing the temperature dependence of σ: "
    "σc(h,T) = (10)(ρs/ρ)h_corr^(−1/4) × 10⁻⁵ cm³/sec-cm.",
)
_FILM = Source(
    cite=_CITE + "eqs. 4, 5 and 59",
    url=_THESIS,
    quote="the superfluid velocity, vs, is related to the transfer rate per unit circumference, σ, by: "
    "σ = (ρs/ρ)vs d, where d is the thickness of the film. … d = k/h^(1/3) … k is a constant, for a given substrate "
    "material, which is equal to 3.0 × 10⁻⁶ cm^(4/3) for clean glass. … the proper distance to use for determining the film "
    "thickness is a distance: h_corr = h + h' > h.",
)
_RIM = Source(
    cite=_CITE + "§I.B",
    url=_THESIS,
    quote="They also observed that, for constricted beakers, the total transfer rate was proportional to the smallest "
    "circumference separating the levels. In addition, the flow was nearly independent of the level difference and "
    "the length of the film.",
)
_DAUNT = Source(
    cite="K. R. Atkins, “Transfer Rates in Liquid Helium Films”, Nature 161, 925 (1948), abstract",
    url="https://doi.org/10.1038/161925b0",
    quote="In previous investigations of these films by Daunt and Mendelssohn, the rate of flow was observed to be "
    "almost independent of such factors as the pressure head or the height of the film, and varied only with the "
    "temperature, rising from zero at the λ-point to 7·5 × 10⁻⁵ cm.³/sec. per cm. width of film below 1·5° K.",
)
_SHARES = Source(
    cite=_DB + "table 2.4",
    url=_TABLES,
    quote="Recommended values of superfluid and normal fluid density ratios for helium II as a function of "
    "temperature … T90 (K), ρs/ρ: … 1.25, 0.966; 1.3, 0.955; … 1.50, 0.889; … 1.60, 0.838; 1.65, 0.807",
)
_VISCOUS = Source(
    cite=_DB + "tables 12.3 and 1.2",
    url=_TABLES,
    quote="Recommended values of the viscosity of liquid 4He at the saturated vapor pressure … 2.2 K, "
    "2.635 × 10⁻⁶ Pa·s … density … 2.20 K, 1.461 049 × 10⁻¹ g/cm³",
)
_THIN = Source(
    cite="Wikipedia, “Thin-film equation”, §Definition",
    url="https://en.wikipedia.org/wiki/Thin-film_equation",
    quote="where the fluid flux Q is Q = h³/(3μ) [∇(γ∇²h + ρg·ê_n) + ρg·ê_i] + h²/(2μ) A, and μ is the viscosity (or dynamic viscosity) of the "
    "liquid, h(x,y,t) is film thickness, γ is the interfacial tension between the liquid and the gas phase above it, "
    "ρ is the liquid density and A the surface shear.",
)

#: The sources' numbers, written out again, not taken from the engine.
_SHARE_16 = 0.838
_K_CM = 3.0e-6
#: The page's cup: 1 cm across, 5 cm deep, full to 0.5 cm under the rim.
_ACROSS_CM = 1.0
_FROM_CM, _TO_CM = 0.5 + 1.5, 5.0 + 1.5
_STRIPS = 2000


def _strips(seconds_per_cm: Callable[[float], float]) -> float:
    """The time from full to empty in hours: the level's way cut into thin strips, each
    taken at the rate of its middle, and Simpson's weights for the rest."""
    step = (_TO_CM - _FROM_CM) / _STRIPS
    total = 0.0
    for i in range(_STRIPS):
        low = _FROM_CM + i * step
        ends = seconds_per_cm(low) + seconds_per_cm(low + step)
        total += (ends + 4 * seconds_per_cm(low + step / 2)) / 6 * step
    return total / 3600


def _frictionless(over_cm: float) -> float:
    """How long the level takes for a centimetre: the cup's circle over what its edge lets by."""
    return _ACROSS_CM / (4 * 10e-5 * _SHARE_16 * over_cm**-0.25)


def _viscous(over_cm: float) -> float:
    """The same with friction: ``ρg·d³/(3μ)`` over each centimetre of the edge, in SI."""
    film_m = _K_CM / over_cm ** (1 / 3) / 100
    flow_m2_s = 146.10 * 9.80665 * film_m**3 / (3 * 2.635e-6)
    return _ACROSS_CM / (4 * flow_m2_s * 1e4)


def _setting(temp_k: float, inside_mm: float, depth_mm: float, level_mm: float) -> dict[str, float | str]:
    return {"temp_k": temp_k, "inside_mm": inside_mm, "depth_mm": depth_mm, "level_mm": level_mm}


def _case(cup: engine.Cup) -> engine.HeliumFigures:
    return engine.figures(cup)


#: Duthler's beakers: 3 mm across, 10 cm deep; the rim 7.233 and 6.894 cm over the liquid.
_BEAKER_165 = engine.Cup(1.65, 3.0, 100.0, 100 - 72.33)
_BEAKER_128 = engine.Cup(1.28, 3.0, 100.0, 100 - 68.94)
_FULL_15 = engine.Cup(1.5)
_PAGE = engine.Cup()

CASES: tuple[Case, ...] = (
    Case(
        key="warmer",
        unit="cm³/(h·cm)",
        expected=lambda: 4.875e-5 * 3600,
        measured=lambda: _case(_BEAKER_165).rate_cm2_h,
        # The law against one beaker of the 1.65 K table, whose runs scatter by some 10 % at one height.
        tolerance=0.1,
        sources=(_WARMER, _LAW, _SHARES),
        setting=_setting(1.65, 3.0, 100.0, 100 - 72.33),
    ),
    Case(
        key="colder",
        unit="cm³/(h·cm)",
        expected=lambda: 6.254e-5 * 3600,
        measured=lambda: _case(_BEAKER_128).rate_cm2_h,
        # One factor for both temperatures: at 1.28 K the law lies 10 % under this beaker.
        tolerance=0.12,
        sources=(_COLDER, _LAW, _SHARES),
        setting=_setting(1.28, 3.0, 100.0, 100 - 68.94),
    ),
    Case(
        key="daunt",
        unit="cm³/(h·cm)",
        expected=lambda: 7.5e-5 * 3600,
        measured=lambda: _case(_FULL_15).rate_cm2_h,
        # Their rate knows no height; the page's falls by a quarter from the full to the empty cup.
        tolerance=0.1,
        sources=(_DAUNT, _LAW),
        setting=_setting(1.5, 10.0, 50.0, 45.0),
    ),
    Case(
        key="speed",
        unit="cm/s",
        # v = σ·ρ/(ρs·d): the share cancels, 10⁻⁴·2^(−1/4)/(3·10⁻⁶·2^(−1/3)) = 35.3 cm/s.
        expected=lambda: 10e-5 * _FROM_CM**-0.25 / (_K_CM / _FROM_CM ** (1 / 3)),
        measured=lambda: _case(_PAGE).speed_cm_s,
        tolerance=1e-9,
        sources=(_FILM, _LAW),
        derived=True,
        setting=_setting(1.6, 10.0, 50.0, 45.0),
    ),
    Case(
        key="empty",
        unit="h",
        expected=lambda: _strips(_frictionless),
        measured=lambda: _case(_PAGE).whole_h or 0.0,
        # Two thousand strips against the closed form.
        tolerance=1e-9,
        sources=(_LAW, _RIM, _SHARES),
        derived=True,
        setting=_setting(1.6, 10.0, 50.0, 45.0),
    ),
    Case(
        key="friction",
        unit="h",
        expected=lambda: _strips(_viscous),
        measured=lambda: _case(_PAGE).sticky_h,
        tolerance=1e-9,
        sources=(_THIN, _VISCOUS, _FILM),
        derived=True,
        setting=_setting(1.6, 10.0, 50.0, 45.0),
    ),
)
