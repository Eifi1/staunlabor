"""Where did the earth shake?, checked: the km a second of lag gives in the
page's crust, against English Wikipedia's "multiply by 8 kilometers per
second"; the lag straight above a quake 33 km deep, against the USGS table of
the IASPEI 1991 model; Richter's zero, 1 µm at 100 km on a Wood–Anderson,
against the IASPEI standard formula the page reads magnitudes with; two
magnitudes apart, a hundred times the swing; three circles that meet at the
epicentre; and three spheres that give the depth (derived).

The task's references were written from memory. They hold: English
Wikipedia's "Seismic wave", "Epicenter", "P wave", "S wave" and "Richter
scale", the SED's questions and answers. Richter's own formula is a table, so
the page reads magnitudes with the IASPEI standard (Bormann & Dewey 2012),
Hutton and Boore's form of it; the crust's speeds are the IASPEI 1991 model's
upper crust (Kennett & Engdahl 1991), read from ObsPy's copy of the model.

There is no time loop: the page draws the browser port (``simulate/quake.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' numbers and formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import earthquake as engine

_URL_WAVE = "https://en.wikipedia.org/wiki/Seismic_wave"
_URL_RICHTER = "https://en.wikipedia.org/wiki/Richter_scale"
_URL_IASPEI = "https://doi.org/10.2312/GFZ.NMSOP-2_IS_3.3"
_CITE_IASPEI = "P. Bormann, J. W. Dewey, “The new IASPEI standards for determining magnitudes from digital data”, NMSOP-2, IS 3.3 (2012)"
_URL_SED = "https://eida.ethz.ch/fdsnws/station/1/query?network=CH&station=ZUR,DAVOX,SENIN&level=station&format=text"

_EIGHT = Source(
    cite="Wikipedia, “Seismic wave”, §Usefulness of P and S waves in locating an event",
    url=_URL_WAVE,
    quote="A quick way to determine the distance from a location to the origin of a seismic wave less than 200 km "
    "away is to take the difference in arrival time of the P wave and the S wave in seconds and multiply by 8 "
    "kilometers per second.",
)
_IASP91 = Source(
    cite="B. L. N. Kennett, E. R. Engdahl, “Traveltimes for global earthquake location and phase identification”, "
    "Geophys. J. Int. 105 (1991) 429, the IASPEI 1991 model as ObsPy distributes it (iasp91.tvel: depth in km, "
    "P and S speed in km/s, density)",
    url="https://github.com/obspy/obspy/blob/master/obspy/taup/data/iasp91.tvel",
    quote='IASPEI91 P Model (138 layers) no "discontinuity" at 120, 760 km) IASPEI91 S Model (67 values to cmb) '
    "0.000 5.8000 3.3600 2.7200 20.000 5.8000 3.3600 2.7200 20.000 6.5000 3.7500 2.9200 35.000 6.5000 3.7500 2.9200",
)
_SED_SPEEDS = Source(
    cite="Schweizerischer Erdbebendienst, FAQ, “Was sind P-, S-, Love- und Rayleigh-Wellen?”",
    url="https://www.seismo.ethz.ch/de/knowledge/faq/what-are-p-s-love-and-rayleigh-waves/",
    quote="Die Ausbreitungsgeschwindigkeit der P-Wellen beträgt etwa 6 bis 8 km/s (je nach Gesteinsschicht). Da die "
    "P-Wellen die schnellsten Erdbebenwellen sind, erreichen sie die seismischen Stationen als erste. … S-Wellen "
    "breiten sich abhängig von der Gesteinsschicht mit etwa 3 bis 4 km/s aus und treffen daher stets nach den "
    "P-Wellen ein.",
)
_USGS = Source(
    cite="U.S. Geological Survey, Earthquake Hazards Program, “Earthquake Travel Times”, table of P and S-P versus "
    "distance (columns: Delta Degrees, Time of P Wave min and sec, S-P Time min and sec)",
    url="https://www.usgs.gov/programs/earthquake-hazards/earthquake-travel-times",
    quote="P and S-P travel times as a function of source distance for an earthquake 33 km deep. The Time of the "
    "first arriving P phase is given, along with the time difference between the S and P phases. The latter time is "
    "known as the S minus P time. … 0.0 0 5.4 0 4.0 … This table is based on the iasp91 model of Kennett and Engdahl "
    "(1991) and was generated with the program ARTIM written by R. Buland.",
)
_STATIONS = Source(
    cite="Schweizerischer Erdbebendienst, FDSN station service (network, station, latitude, longitude, elevation, "
    "site, start)",
    url=_URL_SED,
    quote="CH|DAVOX|46.7805|9.87952|1830.0|Davos, Dischmatal, GR|2002-07-24T00:00:00| … CH|SENIN|46.36335|7.29938|"
    "2019.6|Lac de Senin, Sanetsch, VS|2002-02-06T00:00:00| … CH|ZUR|47.36921|8.58088|510.0|Zuerich, Degenried, ZH|"
    "1998-04-14T00:00:00|",
)
_RICHTER_ZERO = Source(
    cite="Wikipedia, “Richter scale”, §Development",
    url=_URL_RICHTER,
    quote="The scale was calibrated by defining a magnitude 0 shock as one that produces (at a distance of 100 km "
    "(62 mi)) a maximum amplitude of 1 μm (0.001 mm) on a seismogram recorded by a Wood-Anderson torsion "
    "seismometer.",
)
_IASPEI_ML = Source(
    cite=f"{_CITE_IASPEI}, §3.2, eq. (1)",
    url=_URL_IASPEI,
    quote="ML = log10(A) + 1.11 log10R + 0.00189∗R - 2.09, (1) where: A = maximum trace amplitude in nm that is "
    "measured on output from a horizontal-component instrument that is filtered so that the response of the "
    "seismograph/filter system replicates that of a Wood-Anderson standard seismograph but with a static "
    "magnification of 1 (see Table 1 and Figure 1); R = hypocentral distance in km, typically less than 1000 km.",
)
_IASPEI_2080 = Source(
    cite=f"{_CITE_IASPEI}, §3.2",
    url=_URL_IASPEI,
    quote="Equation (1) is an expansion of that of Hutton and Boore (1987). The constant term in equation (1), -2.09, "
    "is based on an experimentally determined static magnification of the Wood-Anderson of 2080, rather than the "
    "theoretical magnification of 2800 that was specified by the seismograph´s manufacturer.",
)
_HUNDRED = Source(
    cite="Wikipedia, “Richter scale”, introduction",
    url=_URL_RICHTER,
    quote="(For example, an increase from magnitude 3 to magnitude 5 corresponds to a hundredfold increase in "
    "measured seismic-wave amplitude.)",
)
_TENFOLD = Source(
    cite="Wikipedia, “Richter scale”, §Richter magnitudes",
    url=_URL_RICHTER,
    quote="Because of the logarithmic basis of the scale, each whole number increase in magnitude represents a "
    "tenfold increase in measured amplitude.",
)
_CIRCLES = Source(
    cite="Wikipedia, “Seismic wave”, §Usefulness of P and S waves in locating an event, figure",
    url=_URL_WAVE,
    quote="The hypocenter/epicenter of an earthquake is calculated by using the seismic data of that earthquake from "
    "at least three different locations. The hypocenter/epicenter is found at the intersection of three circles "
    "centered on three observation stations, here shown in Japan, Australia and the United States. The radius of "
    "each circle is calculated from the difference in the arrival times of P and S waves at the corresponding "
    "station.",
)
_THIRD = Source(
    cite="Wikipedia, “Epicenter”, §Determination",
    url="https://en.wikipedia.org/wiki/Epicenter",
    quote="One seismograph would give the distance, but that could be plotted as a circle, with an infinite number "
    "of possibilities. Two seismographs would give two intersecting circles, with two possible locations. Only with "
    "a third seismograph would there be a precise location.",
)
_HYPOCENTRE = Source(
    cite="Schweizerischer Erdbebendienst, FAQ, “Was ist ein Hypozentrum und ein Epizentrum?”",
    url="https://www.seismo.ethz.ch/de/knowledge/faq/what-are-the-hypocentre-and-epicentre/",
    quote="Ein Hypozentrum bezeichnet die Lage eines Erdbebenherdes im Untergrund (Ort, von wo aus sich seismische "
    "Wellen ausbreiten) und wird üblicherweise in Tiefe, geographischer Länge und Breite angegeben. Ein Epizentrum "
    "ist die senkrechte Projektion eines Hypozentrums auf die Erdoberfläche (Ort, der genau über einem Hypozentrum "
    "liegt) und wird üblicherweise in geographischer Länge und Breite angegeben.",
)
_NEARBY = Source(
    cite="Wikipedia, “Seismic wave”, §Usefulness of P and S waves in locating an event",
    url=_URL_WAVE,
    quote="In the case of local or nearby earthquakes, the difference in the arrival times of the P and S waves can "
    "be used to determine the distance to the event.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_VP = 5.80
_VS = 3.36
#: Lac de Senin (SENIN), laid flat about 46.8° N, 8.2° E on a sphere of 6371 km.
_SENIN = (
    6371.0 * math.radians(7.29938 - 8.2) * math.cos(math.radians(46.8)),
    6371.0 * math.radians(46.36335 - 46.8),
)
#: The page's quake: in the map's middle, 8 km deep, magnitude 4.
_PAGE = engine.Quake()


def _measured(**values: float) -> engine.QuakeFigures:
    """The engine's figures for the page's quake with ``values`` changed."""
    return engine.figures(engine.Quake(**values))


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's quake, crust and exact
    reading, and what the case changes."""
    out: dict[str, float | str] = {
        "east_km": 0.0,
        "north_km": 0.0,
        "depth_km": 8.0,
        "magnitude": 4.0,
        "vp_km_s": _VP,
        "vs_km_s": _VS,
        "reading_s": 0.0,
    }
    out.update(values)
    return out


def _at_senin(f: engine.QuakeFigures) -> engine.Reading:
    return next(r for r in f.readings if r.code == "SENIN")


#: A shallow quake west of the middle, and a deep one to the south-east.
_WEST = {"east_km": -40.0, "north_km": 30.0, "depth_km": 0.0}
_DEEP = {"east_km": 60.0, "north_km": -30.0, "depth_km": 30.0}
#: Richter's zero: magnitude 0 at the surface, 100 km east of Lac de Senin.
_ZERO = {"east_km": _SENIN[0] + 100.0, "north_km": _SENIN[1], "depth_km": 0.0, "magnitude": 0.0}

CASES: tuple[Case, ...] = (
    Case(
        key="eight",
        unit="km/s",
        # The source's rule: 8 km for every second between the P and the S wave.
        expected=lambda: 8.0,
        # 5.80 · 3.36 / (5.80 − 3.36) = 7.987 km a second of lag.
        measured=lambda: engine.figures(_PAGE).factor_km_s,
        # The rule has one digit: half a unit in it, 0.5 of 8.
        tolerance=0.0625,
        sources=(_EIGHT, _IASP91, _SED_SPEEDS),
        setting=_setting(),
    ),
    Case(
        key="straight_down",
        unit="s",
        # The table's S minus P time straight above a quake 33 km deep.
        expected=lambda: 4.0,
        # 33 km · (1/3.36 − 1/5.80) s/km = 4.13 s in the page's one layer.
        measured=lambda: _at_senin(_measured(east_km=_SENIN[0], north_km=_SENIN[1], depth_km=33.0)).lag_s,
        # The table's lower 13 km are the model's faster lower crust, 6.50 and 3.75 km/s:
        # 13 · (1/3.36 − 1/5.80 − 1/3.75 + 1/6.50) = 0.16 s, 4 % of 4.0 s; and it rounds to a tenth.
        tolerance=0.05,
        sources=(_USGS, _IASP91, _STATIONS),
        setting=_setting(east_km=_SENIN[0], north_km=_SENIN[1], depth_km=33.0),
    ),
    Case(
        key="richter_zero",
        unit="µm",
        # Richter's 1 µm on a Wood–Anderson, 100 km from a magnitude 0.
        expected=lambda: 1.0,
        # 10^(0 − 1.11 · 2 − 0.00189 · 100 + 2.09) nm = 0.4797 nm, times 2080: 0.998 µm.
        measured=lambda: _at_senin(_measured(**_ZERO)).amplitude_nm * engine.WOOD_ANDERSON / 1000,
        # The standard's −2.09 has two decimals: half a unit in the last, 10^0.005, is 1.16 %.
        tolerance=10**0.005 - 1,
        sources=(_RICHTER_ZERO, _IASPEI_ML, _IASPEI_2080, _STATIONS),
        setting=_setting(**_ZERO),
    ),
    Case(
        key="hundredfold",
        unit="",
        # The source's hundredfold from magnitude 3 to magnitude 5.
        expected=lambda: 100.0,
        # The swing at Zürich at magnitude 5 over the swing there at magnitude 3.
        measured=lambda: (
            _measured(magnitude=5.0).readings[0].amplitude_nm / _measured(magnitude=3.0).readings[0].amplitude_nm
        ),
        # A power of ten by another hand: rounding only.
        tolerance=1e-12,
        sources=(_HUNDRED, _TENFOLD, _IASPEI_ML),
        setting=_setting(magnitude=5.0),
    ),
    Case(
        key="three_circles",
        unit="km",
        # Where the quake was put: 40 km west of the middle, at the surface.
        expected=lambda: -40.0,
        # Where the three circles of radius lag · 7.987 km cross.
        measured=lambda: _measured(**_WEST).located.east_km,
        # Three circles that meet in one point: rounding only.
        tolerance=1e-9,
        sources=(_CIRCLES, _THIRD, _NEARBY),
        setting=_setting(**_WEST),
    ),
    Case(
        key="depth",
        unit="km",
        # Where the quake was put: 30 km deep.
        expected=lambda: 30.0,
        # What is left of each sphere under the epicentre found, h² = r² − d².
        measured=lambda: _measured(**_DEEP).located.depth_km,
        # Three spheres through one point: rounding only.
        tolerance=1e-9,
        sources=(_HYPOCENTRE, _CIRCLES, _NEARBY),
        derived=True,
        setting=_setting(**_DEEP),
    ),
)
