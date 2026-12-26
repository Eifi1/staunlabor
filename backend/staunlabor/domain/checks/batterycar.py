"""A kilo of petrol, 23 kilos of battery, checked: the battery of a Volkswagen ID.3 Pro S for the range its maker states; what a
Golf uses for 100 km; an electric aeroplane's battery put into the range equation of the DLR's study; and, derived, what a smaller ID.3
takes from its battery for 100 km, the battery added up from what carries it, and the kerosene burnt piece by piece.

The ID.3's energy a kilogram is where the page's car has its own from, and the petrol engine's share is assumed: the first case tests the
way, not the battery, and the third whether 25 % is a sensible assumption.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import energy_density as engine

_ID3 = Source(
    cite="Wikipedia, Volkswagen ID.3 (read on 2026-12-26)",
    url="https://en.wikipedia.org/wiki/Volkswagen_ID.3",
    quote="The Pro S battery weighs 495 kg (1,091 lb). … 77 / 82 kWh … 548 km (341 mi)",
)
_TEST = Source(
    cite="Auto Zeitung, VW Golf gegen VW ID.3, Vergleichstest (Akkukapazität; WLTP-Verbrauch auf 100 km: Golf, ID.3; Reichweite)",
    url="https://www.autozeitung.de/vw-golf-vw-id3-vergleich-300371.html",
    quote="52,0 kWh (netto) … 5,0 l S / 100 km … 15,4 kWh / 100 km … Reichweite elektrisch – 388 km",
)
_DLR = Source(
    cite="M. Hepperle, Electric Flight – Potential and Limitations, DLR, STO-MP-AVT-209 (2012), section 4, equation 8",
    url="https://elib.dlr.de/78726/1/MP-AVT-209-09.pdf",
    quote="In case of battery powered electric aircraft the mass of the aircraft stays constant and hence the range equation is "
    "simplified. … the range equation for battery electric flight",
)
_BURNT = Source(
    cite="M. Hepperle, Electric Flight – Potential and Limitations, DLR, STO-MP-AVT-209 (2012), section 4, equation 9",
    url="https://elib.dlr.de/78726/1/MP-AVT-209-09.pdf",
    quote="The range equations for classical, fuel burning aircraft with variable mass are well known",
)

_CAR = engine.Setup()
#: The ID.3 Pro S's stated range; that of the ID.3 with 52 kWh; the 100 km of the Golf's consumption.
_PRO_S = replace(_CAR, range_km=548.0)
_PURE = replace(_CAR, range_km=388.0)
_HUNDRED = replace(_CAR, range_km=100.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return dict(asdict(setup))


def _flown_km() -> float:
    """The range equation with the page's battery in it: R = E*·η·(L/D)/g·m_battery/m."""
    setup = engine.FLIGHT
    battery = engine.figures(setup).battery_kg or 0.0
    share = battery / (battery + engine.PLANE_KG)
    return setup.battery_wh_kg * 3600 * setup.electric * setup.glide / 9.81 * share / 1000


def _added_up_kg() -> float:
    """The battery that moves the car, the one that moves this battery, the one that moves that, and so on."""
    gives = 156 * 3600 * 0.825
    air = 0.5 * 1.2041 * 0.65 * (90 / 3.6) ** 2
    part = 500e3 * (air + 0.010 * 9.81 * 1435) / gives
    total = 0.0
    for _ in range(40):
        total += part
        part *= 500e3 * 0.010 * 9.81 / gives
    return total


def _burnt_kg() -> float:
    """The way flown backwards from an empty tank in 3000 steps, each with the mass at its middle."""
    each, steps = 9.81 / 16 / (11_800 * 3600 * 0.39), 3000
    metres = 300e3 / steps
    fuel = 0.0
    for _ in range(steps):
        middle = fuel + (11_600 + fuel) * each * metres / 2
        fuel += (11_600 + middle) * each * metres
    return fuel


CASES: tuple[Case, ...] = (
    Case(
        key="pros",
        unit="kg",
        expected=lambda: 495.0,
        measured=lambda: engine.figures(_PRO_S).battery_kg or 0.0,
        # A steady 90 km/h against a cycle with stops, on one made-up drag area.
        tolerance=0.06,
        sources=(_ID3,),
        setting=_setting(_PRO_S),
    ),
    Case(
        key="current",
        unit="kWh",
        # 13.4: from the battery. The 15.4 of the standard are counted at the socket, with the losses in charging.
        expected=lambda: 100 * 52.0 / 388.0,
        measured=lambda: engine.figures(_PURE).battery_kwh_100km or 0.0,
        # 14.1: a steady 90 km/h against a cycle with stops.
        tolerance=0.06,
        sources=(_TEST,),
        setting=_setting(_PURE),
        derived=True,
    ),
    Case(
        key="golf",
        unit="L",
        expected=lambda: 5.0,
        measured=lambda: engine.figures(_HUNDRED).petrol_l_100km,
        # The engine's 25 % are assumed; at 30 % it would be 4.0 L.
        tolerance=0.2,
        sources=(_TEST,),
        setting=_setting(_HUNDRED),
    ),
    Case(
        key="flight",
        unit="km",
        expected=lambda: engine.FLIGHT.range_km,
        measured=_flown_km,
        tolerance=1e-9,
        sources=(_DLR,),
        setting=_setting(engine.FLIGHT),
    ),
    Case(
        key="series",
        unit="kg",
        expected=_added_up_kg,
        measured=lambda: engine.figures(_CAR).battery_kg or 0.0,
        tolerance=1e-9,
        sources=(_DLR,),
        setting=_setting(_CAR),
        derived=True,
    ),
    Case(
        key="burnt",
        unit="kg",
        expected=_burnt_kg,
        measured=lambda: engine.figures(engine.FLIGHT).fuel_kg,
        tolerance=1e-6,
        sources=(_BURNT,),
        setting=_setting(engine.FLIGHT),
        derived=True,
    ),
)
