# MARGINS OPUS 31 Geospatial Access Map

Interactive React + Leaflet prototype for:

**MARGINS: Geospatial Analysis of Social Margins in Cervical Cancer Screening Access among Seasonal Migrant Women in Rural Poland**

## How to Run

The quickest local demo is the no-build standalone file:

```powershell
cd C:\Users\omoye\Documents\Codex\2026-06-09\build-an-interactive-visually-appealing-and\outputs\margins-map-prototype
python -m http.server 4173 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:4173/standalone.html
```

The project also includes a Vite-oriented React source entry in `src/main.jsx` and `package.json` for a normal web deployment workflow when `npm` is available.

## What Is Included

- Full Poland map using OpenStreetMap base tiles.
- All 16 Polish voivodeships in the filter.
- Selectable voivodeship, service, distance category, and search filters.
- Aggregated rural seasonal-worker locations.
- Clinic markers for cervical screening, cytology, gynaecology, and preventive health services.
- Distance/access lines between selected worker areas and matching clinics.
- Clinic cards, popups, legend, data table, reset button, and CSV export.
- Explicit participant-privacy notice.

## Data Status

This prototype now uses **real NFZ-listed clinic records** for the cervical cancer prevention program, with one provider record per voivodeship.

Clinic names, addresses, and contact numbers were pulled from the NFZ `Gdzie się leczyć` program search for `Profilaktyka raka szyjki macicy` (`specjalizacja=1242`). The worker origins, simplified voivodeship boundary layer, marker coordinates, straight-line distances, and travel-time estimates remain prototype data.

Source endpoints used:

- NFZ program search page: `https://gsl.nfz.gov.pl/GSL/GSL/ProgramyProfilaktyczne`
- NFZ program dictionary: `https://gsl.nfz.gov.pl/GSL/Dictionary/ZakresyAll?kod_typ=19`
- NFZ cervical-screening search pattern: `https://gsl.nfz.gov.pl/GSL/GSL/ProgramyProfilaktyczneSearch?specjalizacja=1242&wojewodztwo={TERYT_CODE}`

Before research analysis or public presentation as evidence, replace demo data with validated sources such as:

- A full NFZ provider export or repeated NFZ GSL extracts for all relevant providers, not just one selected record per voivodeship.
- Official provider registries and clinic contact datasets.
- Official Polish administrative boundaries from GUGiK or another authoritative GIS source.
- Validated road and public-transport routing results from OSRM, OpenRouteService, GTFS/OTP, or comparable routing infrastructure.

## Privacy Note

The app intentionally models worker origins as aggregated rural areas, municipalities, or approximate workplace clusters. It must not be populated with exact private residences or personally identifying participant locations.
