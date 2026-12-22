"""Why the earth does not freeze, checked: the ground without absorbing air and
under Wikipedia's one layer of ``ε`` = 0.78, both by the idealized greenhouse
model's formulas with its own sun of 1366 W/m²; the layer's step in ``ε`` for
twice the CO₂ by its ``ΔF↑ = Δε(σT_a⁴ − σT_s⁴)`` and Myhre's ``5.35·ln``; the
warming with the water vapour against its 2.4 K; the page's greenhouse effect in
W/m² against the IPCC's 159 W/m²; and the ocean's warming after a doubling
against the closed solution of its equation (derived).

The task's references were written from memory. English Wikipedia's
"Idealized greenhouse model", "Radiative forcing", "Earth's energy budget" and
"Greenhouse effect" hold, read from their wikitext. Myhre et al. (1998) was
read as its abstract (Crossref; the publisher's page and PDF answered 403); its
5.35 comes through Wikipedia. The IPCC's sixth report (chapter 7) answered 403
at ipcc.ch: its numbers come through Wikipedia, which cites them by page. NASA
Earth Observatory's energy budget, now at science.nasa.gov, holds.

The page draws the browser port (``simulate/greenhouse.ts``), held to this
engine by ``engine-cases.json``; what is measured here is the engine's
:func:`~staunlabor.domain.experiments.greenhouse.figures` and
:func:`~staunlabor.domain.experiments.greenhouse.course`, the numbers the page
shows. The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import greenhouse as engine

_URL_IDEAL = "https://en.wikipedia.org/wiki/Idealized_greenhouse_model"
_CITE_IDEAL = "Wikipedia, “Idealized greenhouse model”"

_BARE = Source(
    cite=_CITE_IDEAL + ", §§“Simplified energy flows”, “The energy balance solution”, “Application to Earth”",
    url=_URL_IDEAL,
    quote="For application to planet Earth, appropriate values are S0=1366 W m−2 and αP=0.30. … Te ≡ [ ¼ S0(1−αp) "
    "/ σ ]^¼ … Te is also the solution for Ts, for the case of ε=0, or no atmosphere … Using the parameters defined "
    "above to be appropriate for Earth, Te = 255 K = −18 C … ε | Ts (K) | Ts (C) … 0 | 254.8 | -18.3",
)
_LAYER = Source(
    cite=_CITE_IDEAL + ", §§“The energy balance solution”, “Application to Earth”",
    url=_URL_IDEAL,
    quote="Energy equilibrium of the atmosphere can be either derived from the two above equilibrium conditions, or "
    "independently deduced: 2εσTa⁴ − εσTs⁴ = 0 … Ts = [ S0(1−αp)/(4σ) · 1/(1−ε/2) ]^¼ … For ε=0.78, Ts = 288.3 K "
    "Ta = 242.5 K. This value of Ts happens to be close to the published 287.2 K of the average global “surface "
    "temperature” based on measurements.",
)
_PSU = Source(
    cite="Penn State, METEO 469, Lesson 5, “One-Layer Energy Balance Model”",
    url="https://courses.ems.psu.edu/meteo469/node/198",
    quote="Let us use the standard values of A = 0.3 and S = 1370 W / m 2 . If we take ε = 0 (which is equivalent to "
    "there being no greenhouse effect), we get our original blackbody result Ts = 255 K = -18°C. Too cold! If we "
    "take ε = 1 (which is equivalent to a perfectly IR absorbing atmosphere), we get the result Ts = 303 K = 30°C. "
    "Too warm! However, if we take ε = 0.77 (i.e., the atmosphere absorbs 77% of the IR radiation incident upon "
    "it), we get a result, Ts = 288 K = 15°C. Just right!",
)
_WINDOW = Source(
    cite=_CITE_IDEAL + ", §“Application to Earth”",
    url=_URL_IDEAL,
    quote="The radiative forcing for doubling carbon dioxide is 3.71 W m−2, in a simple parameterization. … From the "
    "equation for F↑, ΔF↑ = Δε(σTa⁴ − σTs⁴). Using the values of Ts and Ta for ε=0.78 allows for ΔF↑ = -3.71 W m−2 "
    "with Δε=.019. Thus a change of ε from 0.78 to 0.80 is consistent with the radiative forcing from a doubling of "
    "carbon dioxide.",
)
_MYHRE = Source(
    cite="Wikipedia, “Radiative forcing”, §“Carbon dioxide”, after G. Myhre, E. J. Highwood, K. P. Shine, "
    "F. Stordal, Geophys. Res. Lett. 25 (1998) 2715",
    url="https://en.wikipedia.org/wiki/Radiative_forcing",
    quote="A simplified first-order approximation expression for carbon dioxide (CO2) is: ΔF = 5.35 × ln((C0+ΔC)/C0) "
    "(W m−2), where C0 is a reference concentration in parts per million (ppm) by volume and ΔC is the concentration "
    "change in ppm. For the purpose of some studies (e.g. climate sensitivity), C0 is taken as the concentration "
    "prior to substantial anthropogenic changes and has a value of 278 ppm as estimated for the year 1750.",
)
_MYHRE_ABSTRACT = Source(
    cite="G. Myhre, E. J. Highwood, K. P. Shine, F. Stordal, “New estimates of radiative forcing due to well mixed "
    "greenhouse gases”, Geophys. Res. Lett. 25 (1998) 2715–2718, abstract (Crossref)",
    url="https://doi.org/10.1029/98GL01908",
    quote="The radiative forcing due to CO2, including shortwave absorption, is 15% lower than the previous IPCC "
    "estimate. … We present updates to simple forcing‐concentration relationships previously used by IPCC.",
)
_VAPOUR = Source(
    cite=_CITE_IDEAL + ", §“Application to Earth”",
    url=_URL_IDEAL,
    quote="For ε=0.80, Ts = 289.5 K. Thus this model predicts a global warming of ΔTs = 1.2 K for a doubling of "
    "carbon dioxide. … A simple surrogate for including this feedback process is to posit an additional increase of "
    "Δε=.02, for a total Δε=.04, to approximate the effect of the increase in water vapor that would be associated "
    "with an increase in temperature. This idealized model then predicts a global warming of ΔTs = 2.4 K for a "
    "doubling of carbon dioxide, roughly consistent with the IPCC.",
)
_FEEDBACK = Source(
    cite="Wikipedia, “Climate change feedbacks”, §“Water vapor feedback (positive)”",
    url="https://en.wikipedia.org/wiki/Climate_change_feedbacks",
    quote="Increases in atmospheric water vapor have been detected from satellites, and calculations based on these "
    "observations place this feedback strength at 1.85 ± 0.32 W/m2·K. This is very similar to model estimates, "
    "which are at 1.77 ± 0.20 W/m2·K Either value effectively doubles the warming that would otherwise occur from "
    "CO2 increases alone.",
)
_EFFECT = Source(
    cite="Wikipedia, “Greenhouse effect”, after IPCC AR6 WG1, ch. 7, p. 968",
    url="https://en.wikipedia.org/wiki/Greenhouse_effect",
    quote="Currently, longwave radiation leaves the surface at an average rate of 398 W/m2, but only 239 W/m2 "
    "reaches space. Thus, the Earth's greenhouse effect can also be measured as an energy flow change of 159 W/m2. … "
    "The normalized greenhouse effect is the fraction of the amount of thermal radiation emitted by the surface that "
    "does not reach space. Based on the IPCC numbers, g̃ = 0.40.",
)
_BUDGET = Source(
    cite="Wikipedia, “Earth's energy budget”, §“Outgoing longwave radiation”",
    url="https://en.wikipedia.org/wiki/Earth%27s_energy_budget",
    quote="A one-layer model produces an approximate description of OLR which yields temperatures at the surface "
    "(Ts=288 Kelvin) and at the middle of the troposphere (Ta=242 K) that are close to observed average values: "
    "OLR ≃ εσTa⁴ + (1−ε)σTs⁴. … Aerosols, clouds, water vapor, and trace greenhouse gases contribute to an effective "
    "value of about ε = 0.78.",
)
_OCEAN = Source(
    cite="R. Kleeman, “Zero-Dimensional Energy Balance Model”, New York University (after T. Huber)",
    url="https://math.nyu.edu/~kleeman/zero_dim_ebm.html",
    quote="We can write the effective heat capacity CE of a 1 square-meter area of the earth as: … Fraction of Earth "
    "Covered by Water (0.7) … Density of Sea Water (1025 kg/m3) … Specific Heat of Water (4186 J/kgoC) … Depth of "
    "Ocean Mixed Layer (70 m) … Thus it may take many years for the temperature to converge to a new equilibrium. "
    "… (Eqn. 4): δT = (Pgain-Ploss) δt / CE",
)

#: Stefan and Boltzmann's constant, W/(m²·K⁴), and a year, s, written out again.
_SIGMA = 5.670374419e-8
_YEAR = 365.25 * 86400
#: Wikipedia's sun and albedo; the page's sun; the CO₂ of 1750 and twice it, ppm.
_WIKI_SUN = 1366.0
_ALBEDO = 0.30
_PAGE_SUN = 1361.0
_C0 = 278.0
_DOUBLED = 556.0
#: Kleeman's mixed layer: its share of the earth, density, heat capacity and depth.
_CAPACITY = 0.7 * 1025.0 * 4186.0 * 70.0
#: The course's moment, years after the doubling.
_AFTER_Y = 2.0


def _setting(
    sun: float = _PAGE_SUN, absorbed: float = 0.78, co2: float = _C0, vapour: str = "off"
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the sun, the albedo 0.30, the air's
    share at 278 ppm, the CO₂ and the water vapour; the ground starting in
    balance at 278 ppm."""
    return {"solar_w_m2": sun, "albedo": _ALBEDO, "absorbed": absorbed, "co2_ppm": co2, "vapour": vapour}


def _planet(sun: float = _PAGE_SUN, absorbed: float = 0.78, co2: float = _C0, vapour: str = "off") -> engine.Planet:
    """The engine's planet for the same setting."""
    return engine.Planet(solar_w_m2=sun, albedo=_ALBEDO, absorbed=absorbed, co2_ppm=co2, vapour=vapour == "on")


def _ground(sun: float, eps: float) -> float:
    """Wikipedia's ``Ts = [S0(1−αp)/(4σ) · 1/(1−ε/2)]^¼``; with ``ε = 0`` its ``Te``."""
    return (sun * (1 - _ALBEDO) / (4 * _SIGMA) / (1 - eps / 2)) ** 0.25


def _step(sun: float, eps: float, ppm: float) -> float:
    """Wikipedia's ``ΔF↑ = Δε(σTa⁴ − σTs⁴)`` solved for ``Δε``, the forcing
    Myhre's ``5.35·ln(C/C0)``, the layer's ``Ta`` from ``2εσTa⁴ = εσTs⁴``."""
    ts = _ground(sun, eps)
    ta = (ts**4 / 2) ** 0.25
    return 5.35 * math.log(ppm / _C0) / (_SIGMA * ts**4 - _SIGMA * ta**4)


def _after(years: float) -> float:
    """The ground ``years`` after the doubling, from the closed solution of
    ``C·dT/dt = Q − bT⁴`` (``b = (1 − ε/2)σ``, ``T∞⁴ = Q/b``):
    ``t = C/b·[F(T) − F(T₀)]``, ``F(T) = (ln((T∞ + T)/(T∞ − T)) + 2·atan(T/T∞))/(4T∞³)``,
    solved for ``T`` by halving."""
    eps = 0.78 + _step(_PAGE_SUN, 0.78, _DOUBLED)
    start, end = _ground(_PAGE_SUN, 0.78), _ground(_PAGE_SUN, eps)
    b = (1 - eps / 2) * _SIGMA

    def f(t: float) -> float:
        return (math.log((end + t) / (end - t)) + 2 * math.atan(t / end)) / (4 * end**3)

    goal = b * years * _YEAR / _CAPACITY + f(start)
    lo, hi = start, end
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if f(mid) < goal else (lo, mid)
    return (lo + hi) / 2


def _course() -> float:
    planet = _planet(co2=_DOUBLED)
    run = engine.course(planet, engine.surface_k(_planet()))
    return run.surface_k[run.year.index(_AFTER_Y)]


CASES: tuple[Case, ...] = (
    Case(
        key="bare",
        unit="K",
        # Wikipedia's sun, no absorbing air: 254.81 K, its table's 254.8 K, −18.3 °C.
        expected=lambda: _ground(_WIKI_SUN, 0.0),
        measured=lambda: engine.figures(_planet(sun=_WIKI_SUN, absorbed=0.0)).surface_k,
        # The same quotient and fourth root by another hand.
        tolerance=1e-12,
        sources=(_BARE, _PSU),
        setting=_setting(sun=_WIKI_SUN, absorbed=0.0),
    ),
    Case(
        key="earth",
        unit="K",
        # Wikipedia's sun and ε = 0.78: 288.33 K, its 288.3 K; the layer 242.45 K, its 242.5 K.
        expected=lambda: _ground(_WIKI_SUN, 0.78),
        measured=lambda: engine.figures(_planet(sun=_WIKI_SUN)).surface_k,
        tolerance=1e-12,
        sources=(_LAYER, _BUDGET, _PSU),
        setting=_setting(sun=_WIKI_SUN),
    ),
    Case(
        key="window",
        unit="",
        # Twice the CO₂ under Wikipedia's sun: Δε = 0.01893, its .019.
        expected=lambda: _step(_WIKI_SUN, 0.78, _DOUBLED),
        measured=lambda: engine.figures(_planet(sun=_WIKI_SUN, co2=_DOUBLED)).window_step,
        tolerance=1e-12,
        sources=(_WINDOW, _MYHRE, _MYHRE_ABSTRACT),
        setting=_setting(sun=_WIKI_SUN, co2=_DOUBLED),
    ),
    Case(
        key="vapour",
        unit="K",
        # Wikipedia's 2.4 K for its Δε = .04; the page's 2 · 0.01893 warms the ground by 2.28 K.
        expected=lambda: 2.4,
        measured=lambda: engine.figures(_planet(sun=_WIKI_SUN, co2=_DOUBLED, vapour="on")).warming_k,
        # Wikipedia rounds .019 up to .02, twice: its .04 is 5.7 % more than the page's 0.0379.
        tolerance=0.06,
        sources=(_VAPOUR, _FEEDBACK),
        setting=_setting(sun=_WIKI_SUN, co2=_DOUBLED, vapour="on"),
    ),
    Case(
        key="effect",
        unit="W/m²",
        # The IPCC's 159 W/m², 398 from the surface less 239 to space; the page's earth 152.3 W/m².
        expected=lambda: 159.0,
        measured=lambda: engine.figures(_planet()).effect_w_m2,
        # A twentieth: one temperature for the whole ground against a measured mean of many.
        tolerance=0.05,
        sources=(_EFFECT, _BUDGET),
        setting=_setting(),
    ),
    Case(
        key="course",
        unit="K",
        # The page's earth two years after the CO₂ doubled: 288.77 K, 63 % of the way.
        expected=lambda: _after(_AFTER_Y),
        measured=_course,
        # Runge–Kutta every 0.05 years against the closed solution.
        tolerance=1e-9,
        sources=(_OCEAN, _LAYER, _MYHRE),
        derived=True,
        setting=_setting(co2=_DOUBLED),
    ),
)
