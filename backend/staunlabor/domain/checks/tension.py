"""The ring the water holds, checked: water's tension at 20 °C against the
IAPWS release's equation; the thin-ring rule for the 1949 NBS ring in water
against Wikipedia's ``F = w + 2π·(r_i + r_a)·γ``; the wire just under the level,
pulled up by the liquid it displaces, against the same article's buoyancy in
``w_ring``; the correction factor of the page's greatest pull against Zuidema
and Waters' fit, in water and in the NBS soap solution of 30.0 dyn/cm; and a
wide ring of thin wire, whose greatest pull comes where Maxwell and Rayleigh's
flat edge stands straight up, ``√2·a`` above the level (derived).

The task's references were written from memory. Harkins and Jordan's paper
(J. Am. Chem. Soc. 52, 1930) and Zuidema and Waters' (Ind. Eng. Chem. Anal. Ed.
13, 1941), behind ACS's paywall, and Huh and Mason's (Colloid Polym. Sci. 253,
1975), behind Springer's, were not read: the fit's constants are English
Wikipedia's. The OECD's Test Guideline 115, whose table corrects readings of a
9.55 mm ring after Harkins and Jordan, and the EU's method A.5 answered with a
bot challenge and were not read either. The ring is the one Hattiangdi, Walton
and Hoffman used for their soap solutions (J. Res. NBS 42, 1949), read from
NIST's scan.

There is no time loop: the page draws the browser port (``simulate/tension.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and :func:`pull_n`, the numbers the page shows. The
expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import du_nouy_ring as engine

_URL_RING = "https://en.wikipedia.org/wiki/Du_No%C3%BCy_ring_method"
_URL_NBS = "https://nvlpubs.nist.gov/nistpubs/jres/42/jresv42n4p361_a1b.pdf"

_IAPWS = Source(
    cite="IAPWS R1-76(2014), Revised Release on Surface Tension of Ordinary Water Substance, p. 4 and Table 1 "
    "(the symbols set in Greek again)",
    url="https://iapws.org/technical-guidance/release/Surf-H2O",
    quote="The following recommended interpolating equation gives values of surface tension within the stated "
    "uncertainty: σ = Bτ^μ(1 + bτ) where σ = surface tension τ = 1 − T / Tc T = absolute temperature Tc = 647.096 K "
    "B = 235.8 mN/m b = −0.625 μ = 1.256 … [Table 1:] 20 72.74 0.36 72.74 0.00",
)
_THIN = Source(
    cite="Wikipedia, “Du Noüy ring method”, §Description",
    url=_URL_RING,
    quote="F = w_ring + 2π·(r_i + r_a)·γ, where r_i is the radius of the inner ring of the liquid film pulled, and "
    "r_a is the radius of the outer ring of the liquid film. … When the ring's thickness is much smaller than its "
    "diameter, this equation can be simplified to F = w_ring + 4πRγ, where R is the average of the inner and outer "
    "radius of the ring",
)
_BUOYANT = Source(
    cite="Wikipedia, “Du Noüy ring method”, §Description",
    url=_URL_RING,
    quote="w_ring is the weight of the ring minus the buoyant force due to the part of the ring below the liquid "
    "surface.",
)
_ARCHIMEDES = Source(
    cite="Wikipedia, “Archimedes' principle”",
    url="https://en.wikipedia.org/wiki/Archimedes%27_principle",
    quote="Archimedes' principle states that the upward buoyant force that is exerted on a body immersed in a fluid, "
    "whether fully or partially, is equal to the weight of the fluid that the body displaces.",
)
_ZW = Source(
    cite="Wikipedia, “Du Noüy ring method”, §Correction factors, §Zuidema–Waters correction factors",
    url=_URL_RING,
    quote="The surface tension and correction factors are expressed by γ = F/(4πR)·f … (f − a)² = (4b/π²)·(1/R²)·"
    "(γ_measured/(ρ_lower − ρ_upper)) + C, where F = maximum pull of rings [dyn/cm], ρ = density of the lower and "
    "upper phases, C = 0.04534 − 1.679 r/R, a = 0.7250, b = 0.0009075 [s²⋅cm⁻¹], r = Du Noüy wire radius, R = Du "
    "Noüy ring radius.",
)
_NBS_RING = Source(
    cite="G. S. Hattiangdi, W. W. Walton, J. I. Hoffman, “Some Physical Chemical Properties of Aqueous Solutions of "
    "Soaps and Soapless Detergents”, J. Res. Natl. Bur. Stand. 42 (1949), RP1974, §III.1 (NIST's scan)",
    url=_URL_NBS,
    quote="A du Nouy tensiometer was used for making surface-tension measurements. The platinum ring had a "
    "circumference of 6.014 cm and a ratio of R/r equal to 53.5. The instrument was calibrated against known "
    "standard weights and also against conductivity water.",
)
_NBS_SOAP = Source(
    cite="Hattiangdi, Walton, Hoffman (1949), Table 1, “Some physical-chemical properties of 2.5 percent aqueous soap "
    "solutions” (NIST's scan)",
    url=_URL_NBS,
    quote="Toilet: … T3 … 25.10 30.0 9.66 420 18 [specific conductance, surface tension in dynes/cm, pH, opacity, "
    "rate of growth of foam]",
)
_WATER = Source(
    cite="Wikipedia, “Water (data page)”, §Physical properties",
    url="https://en.wikipedia.org/wiki/Water_(data_page)",
    quote="0.9982071 g/cm3 at 20 °C",
)
_DORSEY = Source(
    cite="N. E. Dorsey, “Measurement of surface tension”, Scientific Papers of the Bureau of Standards 21 (1926), "
    "S540, §III.12 (NIST's scan)",
    url="https://nvlpubs.nist.gov/nistpubs/scientificpapers/nbsscientificpaper540vol21p563_a2b.pdf",
    quote="Timberg (75) measured the maximum pull exerted by the surface as a thin horizontal ring of platinum was "
    "detached from the liquid surface. In reducing his observations he assumed that this pull is equal to the "
    "product of the surface tension times the sum of the outer and the inner perimeters of the ring. This "
    "approximation is of a low order.",
)
_MAXWELL = Source(
    cite="J. C. Maxwell, Lord Rayleigh, “Capillary Action”, Encyclopædia Britannica, 11th ed. (1911), vol. 5, "
    "Wikisource",
    url="https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Capillary_Action",
    quote="or if we suppose P1 fixed and P2 variable, we may write cos θ = constant − ½ g ρ y²/T This equation gives "
    "a relation between the inclination of the curve to the horizon and the height above the level of the liquid. "
    "… Resolving vertically we find that the weight of the liquid raised above the level must be equal to "
    "T (sin θ2 − sin θ1)",
)
_CAPILLARY = Source(
    cite="Wikipedia, “Capillary length”",
    url="https://en.wikipedia.org/wiki/Capillary_length",
    quote="In the case of a fluid–fluid interface, for example a drop of water immersed in another liquid, the "
    "capillary length denoted λc or lc is most commonly given by the formula, λc = √(γ/(Δρ g))",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.80665
_WATER_DENSITY = 998.2071
_PLATINUM = 21_452.0
#: The NBS ring: 6.014 cm round, its radius 53.5 times its wire's.
_R_NBS = 0.06014 / (2 * math.pi)
_WIRE_NBS = _R_NBS / 53.5
_SOAP_N_M = 0.0300


def _iapws_n_m(temp_k: float) -> float:
    """The release's ``σ = B·τ^μ·(1 + b·τ)``, ``B`` in N/m."""
    tau = 1 - temp_k / 647.096
    return 0.2358 * tau**1.256 * (1 - 0.625 * tau)


_WATER_N_M = _iapws_n_m(293.15)


def _zw(radius_m: float, wire_m: float, pull_n: float, density: float) -> float:
    """Zuidema and Waters' ``f = a + √((4b/π²)·(1/R²)·(P/(D − d)) + C)`` in their
    units: ``R`` in cm, ``P = F/(4πR)`` in dyn/cm, the density in g/cm³."""
    apparent_dyn_cm = pull_n / (4 * math.pi * radius_m) * 1000
    radius_cm = radius_m * 100
    c = 0.04534 - 1.679 * wire_m / radius_m
    return 0.7250 + math.sqrt(4 * 0.0009075 / math.pi**2 / radius_cm**2 * apparent_dyn_cm / (density / 1000) + c)


def _figures(ring: engine.Ring) -> engine.TensionFigures:
    return engine.figures(engine.solve(ring))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the NBS ring in water, raised to its
    greatest pull, and what the case changes."""
    out: dict[str, float | str] = {"radius_m": _R_NBS, "wire_m": _WIRE_NBS, "liquid": "water", "height": "greatest"}
    out.update(values)
    return out


_NBS = engine.Ring(radius_m=_R_NBS, wire_m=_WIRE_NBS)
_SOAP = engine.Ring(radius_m=_R_NBS, wire_m=_WIRE_NBS, liquid="soap")
#: A wide ring of thin wire: 50 mm round its axis, 0.05 mm wire.
_WIDE = engine.Ring(radius_m=0.05, wire_m=0.00005)

CASES: tuple[Case, ...] = (
    Case(
        key="iapws",
        unit="mN/m",
        # 235.8 · 0.546976^1.256 · (1 − 0.625 · 0.546976) = 72.736 mN/m: the table's 72.74.
        expected=lambda: 1000 * _iapws_n_m(293.15),
        measured=lambda: 1000 * _figures(_NBS).tension_n_m,
        # The release's equation by another hand.
        tolerance=1e-12,
        sources=(_IAPWS,),
        setting=_setting(height="start"),
    ),
    Case(
        key="thin_ring",
        unit="mN",
        # 2π · ((R − r) + (R + r)) · 72.736 mN/m, R = 6.014 cm/2π = 9.572 mm: 8.749 mN.
        expected=lambda: 1000 * 2 * math.pi * ((_R_NBS - _WIRE_NBS) + (_R_NBS + _WIRE_NBS)) * _WATER_N_M,
        measured=lambda: 1000 * _figures(_NBS).ideal_n,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_THIN, _NBS_RING, _IAPWS, _DORSEY),
        setting=_setting(height="start"),
    ),
    Case(
        key="buoyancy",
        unit="mN",
        # The wire's 2π·R·π·r² = 6.047 mm³ of water, pushing up with 0.0592 mN.
        expected=lambda: -1000 * _WATER_DENSITY * _G * 2 * math.pi * _R_NBS * math.pi * _WIRE_NBS**2,
        measured=lambda: 1000 * engine.pull_n(engine.solve(_NBS), -_WIRE_NBS),
        # The wire's volume by another hand; the surfaces are flat, their volumes naught.
        tolerance=1e-9,
        sources=(_BUOYANT, _ARCHIMEDES, _WATER, _NBS_RING),
        setting=_setting(height="start"),
    ),
    Case(
        key="zuidema_water",
        unit="",
        # The page's greatest pull, 9.275 mN, reads as P = 77.11 dyn/cm: f = 0.9371 by the fit, 0.9432 by the page.
        expected=lambda: _zw(_R_NBS, _WIRE_NBS, _figures(_NBS).greatest_n, _WATER_DENSITY),
        measured=lambda: _figures(_NBS).factor,
        # The fit to Harkins and Jordan's tables against the Young–Laplace model: within 1 %.
        tolerance=0.01,
        sources=(_ZW, _NBS_RING, _IAPWS, _WATER),
        setting=_setting(),
    ),
    Case(
        key="zuidema_soap",
        unit="",
        # In the soap solution, 30.0 dyn/cm: 4.067 mN read as P = 33.81 dyn/cm; f = 0.8910 by the fit, 0.8873 here.
        expected=lambda: _zw(_R_NBS, _WIRE_NBS, _figures(_SOAP).greatest_n, _WATER_DENSITY),
        measured=lambda: _figures(_SOAP).factor,
        # As in water: within 1 %.
        tolerance=0.01,
        sources=(_ZW, _NBS_SOAP, _NBS_RING),
        setting=_setting(liquid="soap"),
    ),
    Case(
        key="wide_ring",
        unit="mm",
        # √2 · √(72.736 mN/m / (998.2071 kg/m³ · 9.80665 m/s²)) = √2 · 2.7259 mm = 3.855 mm.
        expected=lambda: 1000 * math.sqrt(2) * math.sqrt(_WATER_N_M / (_WATER_DENSITY * _G)),
        measured=lambda: 1000 * _figures(_WIDE).greatest_m,
        # A ring 18 capillary lengths round, its wire 0.018: the flat edge's limit within 1 %.
        tolerance=0.01,
        sources=(_MAXWELL, _CAPILLARY, _IAPWS, _WATER),
        derived=True,
        setting=_setting(radius_m=0.05, wire_m=0.00005),
    ),
)
