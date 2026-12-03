"""The dancing drop, checked: the lifetime's peak against the Leidenfrost point
of water, the evaporation number against Sobac et al.'s for water at 370 °C,
the vapour film's thickness against the lubrication balance it is drawn from,
its growth with the plate's heat against Biance et al.'s exponent, and the
page's stepped lifetime against the same rate law summed by hand.

The functions the page calls through its port (``simulate/leidenfrost.ts``):
``lifetime_s``, ``evaporation_number``, ``film_m`` and the steps of ``run``.
The expected values are worked out here from the sources' formulas and NIST's
rows for water and its vapour, typed in, never from the engine's own functions.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import leidenfrost as engine

_POINT = Source(
    cite="Wikipedia, “Leidenfrost effect”, introduction",
    url="https://en.wikipedia.org/wiki/Leidenfrost_effect",
    quote="If the pan's temperature is at or above the Leidenfrost point, which is approximately 193 °C (379 °F) "
    "for water, the water skitters across the pan and takes longer to evaporate than it would take if the water "
    "droplets had been sprinkled onto a cooler pan.",
)
_LONGEST = Source(
    cite="Wikipedia, “Leidenfrost effect”, §Details",
    url="https://en.wikipedia.org/wiki/Leidenfrost_effect#Details",
    quote="A drop of water that was vaporized almost immediately at 168 °C (334 °F) persisted for 152 seconds at "
    "202 °C (396 °F). … The Leidenfrost point may also be taken to be the temperature for which the hovering "
    "droplet lasts longest.",
)
_NUMBER = Source(
    cite="B. Sobac, A. Rednikov, S. Dorbolo and P. Colinet, “Leidenfrost effect: Accurate drop shape modeling "
    "and refined scaling laws”, Phys. Rev. E 90, 053011 (2014), §II, Eq. (2), and §V.A (starred quantities "
    "dimensional, as there)",
    url="https://orbi.uliege.be/bitstream/2268/175377/1/PhysRevE.90.053011%20%281%29.pdf",
    quote="with an evaporation number E defined by E = λ*_v μ*_v ΔT*/(γ* ρ*_v ℓ*_c L*). … Apart from the size "
    "Rmax of the drop, E is the only parameter of the problem and depends on the fluid properties and on the "
    "superheat ΔT* = T*_w − T*_sat. While the liquid properties are taken at T*_sat, the vapor properties are "
    "here evaluated at the mean temperature (T*_w + T*_sat)/2 of the vapor film. … we have E = 1.21 × 10⁻⁶ in "
    "the case of water at 1 atm and a substrate temperature T*_w = 370 °C.",
)
_FILM_FLOW = Source(
    cite="B. Sobac, A. Rednikov, S. Dorbolo and P. Colinet, Phys. Rev. E 90, 053011 (2014), §II (starred "
    "quantities dimensional)",
    url="https://orbi.uliege.be/bitstream/2268/175377/1/PhysRevE.90.053011%20%281%29.pdf",
    quote="This pressure excess drives a mostly horizontal Stokes flow with volumetric flux q*_v = −(h*³/12μ*_v) "
    "∇*P*_v, where μ*_v is the vapor dynamic viscosity. … Now, assuming that heat is only transferred by "
    "conduction across the film, the local evaporation flux at the interface is expressed as J* = L*⁻¹ λ*_v "
    "(T*_w − T*_i)/h*, where λ*_v is the vapor thermal conductivity, T*_i is the liquid-vapor interface "
    "temperature equal to the saturation temperature T*_sat [10] and L* is the latent heat of vaporization.",
)
_BIANCE_FILM = Source(
    cite="M. de Wildt, A. Prosperetti, C. Diddens and D. Lohse, “Leidenfrost droplets: The roles of ambient "
    "humidity and internal droplet circulation”, arXiv:2608.01828 (2026), §1, on Biance, Clanet & Quéré, "
    "Phys. Fluids 15, 1632 (2003)",
    url="https://arxiv.org/abs/2608.01828",
    quote="Accurate measurements of the geometry of Leidenfrost droplets began after the seminal paper from Biance "
    "et al. (2003), from which the first experimental measurements of the vapour layer thickness were made, with "
    "results ranging between 30-100μm.",
)
_BIANCE_EXPONENT = Source(
    cite="B. Sobac, A. Rednikov, S. Dorbolo and P. Colinet, Phys. Rev. E 90, 053011 (2014), §IV and note [16], "
    "on Biance, Clanet & Quéré, Phys. Fluids 15, 1632 (2003)",
    url="https://orbi.uliege.be/bitstream/2268/175377/1/PhysRevE.90.053011%20%281%29.pdf",
    quote="While the neck thickness appears to scale as h_neck ∼ E^1/3 whatever the drop size [16] … [16] Note "
    "that Biance et al. [10] predict this exponent only for Rmax ≪ 1, while an exponent 1/4 is found for "
    "Rmax ≫ 1. Pomeau et al. [14] find the right exponent 1/3 in both asymptotic cases.",
)
_AROUND = Source(
    cite="F. Celestini, T. Frisch and Y. Pomeau, “Take-off of small Leidenfrost droplets”, Phys. Rev. Lett. 109, "
    "034501 (2012), arXiv:1206.5932",
    url="https://arxiv.org/abs/1206.5932",
    quote="Let T1 the temperature at infinity and T0 the temperature of the droplet. The temperature field "
    "satisfying Laplace’s equation around an isolated droplet reads : T(r) = T1 + (T0 − T1)R/r.",
)
_LIFETIME = Source(
    cite="B. Sobac, A. Rednikov, S. Dorbolo and P. Colinet, “Leidenfrost Drops”, chapter 7 of Droplet Wetting and "
    "Evaporation (Elsevier, 2015), §7.4",
    url="https://orbi.uliege.be/bitstream/2268/183302/1/chap7.pdf",
    quote="As for the ambient temperature, we assume that the vicinity of the drop is heated up to the temperature "
    "of the substrate, hence T∞ = Tw for the temperature that is formally imposed for Tg at infinity. … We can "
    "now estimate the lifetime of an evaporating Leidenfrost drop τ = ρℓ ∫₀^V₀ dV/(−Ṁ), where V0 is the initial "
    "drop volume. A water Leidenfrost puddle of a few millimeters (V0 = 0.1 mL) evaporates over a substrate at "
    "300 °C in 230 s according to our prediction, including evaporation all around the drop.",
)
_NIST = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, water: saturation at "
    "0.101325 MPa and the isobar at 0.101325 MPa",
    url="https://webbook.nist.gov/cgi/fluid.cgi?Action=Data&Wide=on&ID=C7732185&Type=IsoBar&Digits=5"
    "&P=0.101325&THigh=700&TLow=373.15&TInc=25&RefState=DEF&TUnit=K&PUnit=MPa&DUnit=kg%2Fm3&HUnit=kJ%2Fkg"
    "&WUnit=m%2Fs&VisUnit=Pa*s&STUnit=N%2Fm",
    quote="Temperature (K) | Density (kg/m3) | Viscosity (Pa*s) | Therm. Cond. (W/m*K) … 448.15 | 0.49313 | "
    "1.5192e-05 | 0.031104 … 523.15 | 0.42113 | 1.8249e-05 | 0.038343; saturation, 373.12 K: Density (l) 958.37, "
    "Enthalpy (l) 419.06 kJ/kg, Surf. Tension (l) 0.058917 N/m, Enthalpy (v) 2675.5 kJ/kg",
)

#: Water at 100 °C (NIST): density, heat of vaporisation (2675.5 − 419.06 kJ/kg).
_WATER_RHO = 958.37
_LATENT = (2675.5 - 419.06) * 1e3
#: The vapour at 1 atm (NIST's rows): density, viscosity, conductivity, at the
#: film's mean temperature over a plate at 250 °C (175 °C) and at 400 °C (250 °C).
_VAPOUR_175 = (0.49313, 1.5192e-05, 0.031104)
_VAPOUR_250 = (0.42113, 1.8249e-05, 0.038343)

_BOILING_C = 100.0
_PLATE_C = 250.0
_HOT_C = 400.0
_RADIUS_M = 0.002
#: The temperature Sobac et al. give their evaporation number at, and its value.
_SOBAC_C = 370.0
_SOBAC_E = 1.21e-6
#: Wikipedia's Leidenfrost point of water.
_POINT_C = 193.0
#: The page's chart: every half degree from 105 to 400 °C.
_CHART = tuple(105.0 + 0.5 * k for k in range(591))
#: The pieces of the hand's midpoint sum for the lifetime.
_PIECES = 20000


def _film_hand(vap: tuple[float, float, float], plate_c: float, radius_m: float) -> float:
    """The film whose pressure carries the drop: vapour made at J = k·ΔT/(L·e)
    over the drop's width escapes as q = −e³∇p/(12μ), so p(r) =
    3μw(R² − r²)/e³ with w = J/ρ_v, and the force πR²·3μwR²/(2e³) is the
    weight (4/3)πR³·ρ_w·g: e⁴ = 9μ·k·ΔT·R/(8ρ_v·L·ρ_w·g)."""
    rho_v, mu, k = vap
    return (9 * mu * k * (plate_c - _BOILING_C) * radius_m / (8 * rho_v * _LATENT * _WATER_RHO * G)) ** 0.25


def _scaling_hand() -> float:
    """At one radius the film goes as E^(1/4), and E as k·μ·ΔT/ρ_v (the rest
    is the water's, the same at both plates)."""

    def number(vap: tuple[float, float, float], plate_c: float) -> float:
        rho_v, mu, k = vap
        return k * mu * (plate_c - _BOILING_C) / rho_v

    return (number(_VAPOUR_250, _HOT_C) / number(_VAPOUR_175, _PLATE_C)) ** 0.25


def _scaling_page() -> float:
    return engine.film_m(_HOT_C, _RADIUS_M) / engine.film_m(_PLATE_C, _RADIUS_M)


def _lifetime_hand() -> float:
    """τ = ∫₀^R dr/|dr/dt|, |dr/dt| = (k·ΔT/(ρ_w·L))·(1/(4e) + 1/r): through
    the film's width πr² and round the drop, 4πk·r·ΔT, both into ρ_w·4πr²·dr/dt.
    Summed by the midpoint rule in s = r^(1/4), where it is smooth."""
    k = _VAPOUR_175[2]
    rate = k * (_PLATE_C - _BOILING_C) / (_WATER_RHO * _LATENT)
    top = _RADIUS_M**0.25
    h = top / _PIECES
    total = 0.0
    for j in range(_PIECES):
        s = (j + 0.5) * h
        r = s**4
        e = _film_hand(_VAPOUR_175, _PLATE_C, r)
        total += 4 * s**3 / (rate * (1 / (4 * e) + 1 / r))
    return total * h


def _lifetime_page() -> float:
    """The page's steps of 10 ms on the plate held at 250 °C, until the drop is gone."""
    gone = engine.run(engine.Hotplate(), _PLATE_C, (), 200.0).gone_s
    if gone is None:
        raise ValueError("the drop outlived the run")
    return gone


def _peak_page() -> float:
    """The page's chart scanned every half degree: where the lifetime is longest."""
    plate = engine.Hotplate()
    return max(_CHART, key=lambda c: engine.lifetime_s(plate, c))


def _setting(plate_c: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the plate, the exhibit's point and
    drop, and a drop let fall."""
    return {
        "plate_c": plate_c,
        "leidenfrost_c": engine.LEIDENFROST_C,
        "radius_m": engine.DROP_RADIUS_M,
        "drop": "fall",
    }


CASES: tuple[Case, ...] = (
    Case(
        key="point",
        unit="°C",
        expected=lambda: _POINT_C,
        measured=_peak_page,
        # The chart's half degrees: a peak found a step away would be 0.26 % off.
        tolerance=1e-3,
        sources=(_POINT, _LONGEST),
        setting=_setting(_POINT_C),
    ),
    Case(
        key="number",
        unit="",
        expected=lambda: _SOBAC_E,
        measured=lambda: engine.evaporation_number(_SOBAC_C),
        # Three digits: half a unit in the last is 0.41 %.
        tolerance=5e-3,
        sources=(_NUMBER, _NIST),
        setting=_setting(_SOBAC_C),
    ),
    Case(
        key="film",
        unit="m",
        expected=lambda: _film_hand(_VAPOUR_175, _PLATE_C, _RADIUS_M),
        measured=lambda: engine.film_m(_PLATE_C, _RADIUS_M),
        # The same law written through E and ℓ_c: rounding only.
        tolerance=1e-12,
        sources=(_FILM_FLOW, _BIANCE_FILM, _NIST),
        derived=True,
        setting=_setting(_PLATE_C),
    ),
    Case(
        key="scaling",
        unit="",
        expected=_scaling_hand,
        measured=_scaling_page,
        tolerance=1e-12,
        sources=(_BIANCE_EXPONENT, _NUMBER, _NIST),
        derived=True,
        setting=_setting(_HOT_C),
    ),
    Case(
        key="lifetime",
        unit="s",
        expected=_lifetime_hand,
        measured=_lifetime_page,
        # Steps of 10 ms over some 150 s, the end within the last one taken
        # from r², nearly straight there: under a part in a million.
        tolerance=2e-6,
        sources=(_FILM_FLOW, _AROUND, _LIFETIME, _NIST),
        derived=True,
        setting=_setting(_PLATE_C),
    ),
)
