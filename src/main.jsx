import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  Clipboard,
  Download,
  FilterX,
  MapPin,
  Search,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import {
  accessCategories,
  clinics,
  distanceResults,
  services,
  voivodeshipBoundaries,
  voivodeships,
  workerLocations,
} from './sampleData.js';

const polandCenter = [52.05, 19.35];
const polandBounds = [
  [49.0, 14.05],
  [54.95, 24.25],
];

function formatBool(value) {
  return value ? 'Yes' : 'No';
}

function accessMeta(category) {
  return accessCategories.find((item) => item.id === category) || accessCategories[0];
}

function makeClinicIcon() {
  return L.divIcon({
    className: 'clinic-pin',
    html: '<span></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

const clinicIcon = makeClinicIcon();

function ResetMap({ resetSignal }) {
  const map = useMap();
  React.useEffect(() => {
    map.fitBounds(polandBounds, { padding: [18, 18] });
  }, [map, resetSignal]);
  return null;
}

function VoivodeshipFilter({ value, onChange }) {
  return (
    <label className="control">
      <span>Voivodeship</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="All">All voivodeships</option>
        {voivodeships.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function ServiceFilter({ value, onChange }) {
  return (
    <label className="control">
      <span>Clinic service</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="All">All screening services</option>
        {services.map((service) => (
          <option key={service} value={service}>
            {service}
          </option>
        ))}
      </select>
    </label>
  );
}

function DistanceFilter({ value, onChange }) {
  return (
    <label className="control">
      <span>Access category</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="All">All distances</option>
        {accessCategories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchBox({ value, onChange }) {
  return (
    <label className="control search-control">
      <span>Search</span>
      <div className="search-box">
        <Search size={16} aria-hidden="true" />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Clinic, municipality, service"
        />
      </div>
    </label>
  );
}

function WorkerLocationMarker({ location, isSelected, onSelect }) {
  const radius = Math.max(7, Math.min(18, location.estimated_number_of_seasonal_workers / 22));
  return (
    <CircleMarker
      center={[location.latitude, location.longitude]}
      radius={radius}
      pathOptions={{
        color: isSelected ? '#7a1237' : '#2f6f73',
        fillColor: isSelected ? '#d8336e' : '#48a9a6',
        fillOpacity: 0.82,
        weight: isSelected ? 3 : 2,
      }}
      eventHandlers={{ click: () => onSelect(location.location_id) }}
    >
      <Tooltip direction="top" offset={[0, -4]}>
        {location.location_name}
      </Tooltip>
      <Popup>
        <strong>{location.location_name}</strong>
        <br />
        {location.municipality}, {location.voivodeship}
        <br />
        Aggregated seasonal-worker area: {location.estimated_number_of_seasonal_workers}
        <br />
        Main activity: {location.main_agricultural_activity}
      </Popup>
    </CircleMarker>
  );
}

function ClinicMarker({ clinic, result, onSelect }) {
  const meta = accessMeta(result?.access_category);
  return (
    <Marker
      position={[clinic.latitude, clinic.longitude]}
      icon={clinicIcon}
      eventHandlers={{ click: () => onSelect(clinic.clinic_id) }}
    >
      <Tooltip direction="top">{clinic.clinic_name}</Tooltip>
      <Popup>
        <div className="popup-title">{clinic.clinic_name}</div>
        <div>{clinic.address}</div>
        <div>{clinic.voivodeship}</div>
        <div className="popup-services">{clinic.services_available.join(', ')}</div>
        {result && (
          <div className="popup-distance" style={{ borderColor: meta.color }}>
            {result.distance_km} km · car {result.estimated_travel_time_car} · public transport{' '}
            {result.estimated_travel_time_public_transport}
          </div>
        )}
      </Popup>
    </Marker>
  );
}

function DistanceLine({ origin, clinic, result }) {
  const meta = accessMeta(result.access_category);
  return (
    <Polyline
      positions={[
        [origin.latitude, origin.longitude],
        [clinic.latitude, clinic.longitude],
      ]}
      pathOptions={{ color: meta.color, weight: 4, opacity: 0.76, dashArray: meta.dash }}
    >
      <Tooltip sticky>
        {origin.location_name} to {clinic.clinic_name}: {result.distance_km} km ({meta.label})
      </Tooltip>
    </Polyline>
  );
}

function MapView({
  visibleClinics,
  visibleResults,
  visibleWorkers,
  selectedWorkerId,
  selectedVoivodeship,
  selectedClinicId,
  resetSignal,
  onSelectWorker,
  onSelectClinic,
}) {
  const boundaryStyle = (feature) => {
    const active = selectedVoivodeship === 'All' || feature.properties.name === selectedVoivodeship;
    return {
      color: active ? '#46606f' : '#a9b5bd',
      fillColor: active ? '#dce8ea' : '#f3f5f6',
      fillOpacity: active ? 0.3 : 0.12,
      weight: active ? 1.8 : 0.9,
    };
  };

  return (
    <MapContainer
      className="map"
      bounds={polandBounds}
      maxBounds={[
        [48.4, 13.2],
        [55.4, 25.1],
      ]}
      scrollWheelZoom
      zoomControl
    >
      <ResetMap resetSignal={resetSignal} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <GeoJSON data={voivodeshipBoundaries} style={boundaryStyle} />
      {visibleResults.map((result) => {
        const origin = workerLocations.find((location) => location.location_id === result.origin_location_id);
        const clinic = clinics.find((item) => item.clinic_id === result.destination_clinic_id);
        if (!origin || !clinic) return null;
        return <DistanceLine key={`${result.origin_location_id}-${result.destination_clinic_id}`} origin={origin} clinic={clinic} result={result} />;
      })}
      {visibleWorkers.map((location) => (
        <WorkerLocationMarker
          key={location.location_id}
          location={location}
          isSelected={location.location_id === selectedWorkerId}
          onSelect={onSelectWorker}
        />
      ))}
      {visibleClinics.map((clinic) => {
        const result = visibleResults.find((item) => item.destination_clinic_id === clinic.clinic_id);
        return (
          <ClinicMarker
            key={clinic.clinic_id}
            clinic={clinic}
            result={result}
            isSelected={clinic.clinic_id === selectedClinicId}
            onSelect={onSelectClinic}
          />
        );
      })}
    </MapContainer>
  );
}

function ClinicInfoPanel({ clinicsToShow, selectedClinicId, selectedWorker, results, onSelectClinic }) {
  return (
    <aside className="side-panel" aria-label="Clinic information cards">
      <div className="panel-heading">
        <MapPin size={18} aria-hidden="true" />
        <h2>Clinic Access</h2>
      </div>
      <p className="panel-note">
        Clinic records are sourced from NFZ Gdzie się leczyć results for the cervical cancer prevention program. Distances remain prototype estimates from aggregated worker areas.
      </p>
      <div className="clinic-list">
        {clinicsToShow.map((clinic) => {
          const result = results.find((item) => item.destination_clinic_id === clinic.clinic_id);
          const meta = accessMeta(result?.access_category);
          return (
            <button
              className={`clinic-card ${clinic.clinic_id === selectedClinicId ? 'active' : ''}`}
              key={clinic.clinic_id}
              onClick={() => onSelectClinic(clinic.clinic_id)}
              type="button"
            >
              <span className="card-topline">
                <span className="access-chip" style={{ backgroundColor: meta.color }}>
                  {meta.shortLabel}
                </span>
                <span>{clinic.voivodeship}</span>
              </span>
              <strong>{clinic.clinic_name}</strong>
              <span>{clinic.address}</span>
              <span className="services">{clinic.services_available.join(' · ')}</span>
              {result && (
                <span className="distance-details">
                  From {selectedWorker?.location_name}: {result.distance_km} km, car {result.estimated_travel_time_car}, public transport{' '}
                  {result.estimated_travel_time_public_transport}
                </span>
              )}
              <span className="micro-grid">
                <span>Cytology: {formatBool(clinic.cytology_available)}</span>
                <span>Gynaecology: {formatBool(clinic.gynaecology_available)}</span>
                <span>NFZ: {clinic.NFZ_contract_status}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

function Legend() {
  return (
    <section className="legend" aria-label="Legend">
      <h2>Legend</h2>
      <div className="legend-grid">
        <span className="worker-symbol"></span>
        <span>Aggregated rural worker area</span>
        <span className="clinic-symbol"></span>
        <span>Clinic or preventive health service</span>
        {accessCategories.map((category) => (
          <React.Fragment key={category.id}>
            <span className="line-symbol" style={{ backgroundColor: category.color }}></span>
            <span>{category.label}</span>
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}

function ExportButton({ rows }) {
  const [copyLabel, setCopyLabel] = useState('Copy CSV');
  const headers = [
    'origin_location_id',
    'origin_location_name',
    'destination_clinic_id',
    'clinic_name',
    'voivodeship',
    'distance_km',
    'estimated_travel_time_car',
    'estimated_travel_time_public_transport',
    'access_category',
    'services_available',
    'data_quality_note',
  ];
  const csvText = React.useMemo(() => {
    const csvRows = rows.map((row) =>
      headers
        .map((header) => {
          const value = row[header] ?? '';
          return `"${String(value).replaceAll('"', '""')}"`;
        })
        .join(',')
    );
    return [headers.join(','), ...csvRows].join('\r\n');
  }, [rows]);
  const csvHref = `data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csvText)}`;

  async function copyCsv() {
    try {
      await navigator.clipboard.writeText(csvText);
      setCopyLabel('Copied');
      window.setTimeout(() => setCopyLabel('Copy CSV'), 1800);
    } catch {
      setCopyLabel('Copy failed');
      window.setTimeout(() => setCopyLabel('Copy CSV'), 1800);
    }
  }

  return (
    <div className="export-actions">
      <a
        className="icon-button primary"
        download="margins-selected-clinic-distance-results.csv"
        href={csvHref}
        role="button"
      >
        <Download size={17} aria-hidden="true" />
        Download CSV ({rows.length})
      </a>
      <button className="icon-button" onClick={copyCsv} type="button">
        <Clipboard size={17} aria-hidden="true" />
        {copyLabel}
      </button>
    </div>
  );
}

function DataTable({ rows }) {
  return (
    <section className="data-table-section">
      <div className="section-heading">
        <Table2 size={18} aria-hidden="true" />
        <h2>Selected Clinic-Distance Results</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Worker area</th>
              <th>Clinic</th>
              <th>Voivodeship</th>
              <th>Distance</th>
              <th>Car</th>
              <th>Public transport</th>
              <th>Access</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.origin_location_id}-${row.destination_clinic_id}`}>
                <td>{row.origin_location_name}</td>
                <td>{row.clinic_name}</td>
                <td>{row.voivodeship}</td>
                <td>{row.distance_km} km</td>
                <td>{row.estimated_travel_time_car}</td>
                <td>{row.estimated_travel_time_public_transport}</td>
                <td>{accessMeta(row.access_category).label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function App() {
  const [selectedVoivodeship, setSelectedVoivodeship] = useState('All');
  const [selectedService, setSelectedService] = useState('All');
  const [selectedDistance, setSelectedDistance] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWorkerId, setSelectedWorkerId] = useState('w-maz-01');
  const [selectedClinicId, setSelectedClinicId] = useState('c-maz-01');
  const [resetSignal, setResetSignal] = useState(0);

  const selectedWorker = workerLocations.find((location) => location.location_id === selectedWorkerId) || workerLocations[0];
  const normalizedSearch = searchTerm.trim().toLowerCase();

  React.useEffect(() => {
    if (selectedVoivodeship === 'All') return;
    if (selectedWorker.voivodeship === selectedVoivodeship) return;
    const nextWorker = workerLocations.find((location) => location.voivodeship === selectedVoivodeship);
    if (nextWorker) {
      setSelectedWorkerId(nextWorker.location_id);
    }
  }, [selectedVoivodeship, selectedWorker.voivodeship]);

  const filteredWorkers = useMemo(
    () =>
      workerLocations.filter((location) => {
        const voivodeshipMatch = selectedVoivodeship === 'All' || location.voivodeship === selectedVoivodeship;
        const searchMatch =
          location.location_id === selectedWorker.location_id ||
          !normalizedSearch ||
          [location.location_name, location.municipality, location.voivodeship, location.main_agricultural_activity]
            .join(' ')
            .toLowerCase()
            .includes(normalizedSearch);
        return voivodeshipMatch && searchMatch;
      }),
    [normalizedSearch, selectedVoivodeship, selectedWorker.location_id]
  );

  const filteredResults = useMemo(
    () =>
      distanceResults.filter((result) => {
        if (result.origin_location_id !== selectedWorker.location_id) return false;
        if (selectedDistance !== 'All' && result.access_category !== selectedDistance) return false;
        const clinic = clinics.find((item) => item.clinic_id === result.destination_clinic_id);
        if (!clinic) return false;
        if (selectedVoivodeship !== 'All' && clinic.voivodeship !== selectedVoivodeship) return false;
        if (selectedService !== 'All' && !clinic.services_available.includes(selectedService)) return false;
        if (!normalizedSearch) return true;
        return [clinic.clinic_name, clinic.address, clinic.municipality, clinic.voivodeship, clinic.services_available.join(' ')]
          .join(' ')
          .toLowerCase()
          .includes(normalizedSearch);
      }),
    [normalizedSearch, selectedDistance, selectedService, selectedVoivodeship, selectedWorker]
  );

  const filteredClinics = useMemo(
    () =>
      clinics.filter((clinic) => {
        if (!filteredResults.some((result) => result.destination_clinic_id === clinic.clinic_id)) return false;
        return true;
      }),
    [filteredResults]
  );

  const exportRows = filteredResults.map((result) => {
    const clinic = clinics.find((item) => item.clinic_id === result.destination_clinic_id);
    const origin = workerLocations.find((item) => item.location_id === result.origin_location_id);
    return {
      ...result,
      origin_location_name: origin?.location_name,
      clinic_name: clinic?.clinic_name,
      voivodeship: clinic?.voivodeship,
      services_available: clinic?.services_available.join('; '),
      data_quality_note: 'Clinic record from NFZ GSL cervical cancer prevention program search; worker origins, boundaries, and travel times are prototype estimates',
    };
  });

  function resetFilters() {
    setSelectedVoivodeship('All');
    setSelectedService('All');
    setSelectedDistance('All');
    setSearchTerm('');
    setSelectedWorkerId('w-maz-01');
    setSelectedClinicId('c-maz-01');
    setResetSignal((value) => value + 1);
  }

  return (
    <main>
      <header className="app-header">
        <div>
          <p className="eyebrow">NCN OPUS 31 Research Prototype</p>
          <h1>MARGINS: Screening Access for Seasonal Migrant Women in Rural Poland</h1>
          <p>
            Interactive demonstration of aggregated seasonal-worker areas, cervical screening services, and estimated travel burden across all
            Polish voivodeships.
          </p>
        </div>
        <div className="ethics-badge">
          <ShieldCheck size={22} aria-hidden="true" />
          <span>Privacy-preserving: no individual residences or participant locations are shown.</span>
        </div>
      </header>

      <section className="toolbar" aria-label="Map filters">
        <VoivodeshipFilter value={selectedVoivodeship} onChange={setSelectedVoivodeship} />
        <ServiceFilter value={selectedService} onChange={setSelectedService} />
        <DistanceFilter value={selectedDistance} onChange={setSelectedDistance} />
        <SearchBox value={searchTerm} onChange={setSearchTerm} />
        <button className="icon-button" type="button" onClick={resetFilters}>
          <FilterX size={17} aria-hidden="true" />
          Reset map
        </button>
        <ExportButton rows={exportRows} />
      </section>

      <section className="status-strip">
        <div>
          <Activity size={18} aria-hidden="true" />
          <strong>{selectedWorker.location_name}</strong>
          <span>
            {selectedWorker.municipality}, {selectedWorker.voivodeship}
          </span>
        </div>
        <div>
          <strong>{filteredClinics.length}</strong>
          <span>matching clinics</span>
        </div>
        <div>
          <strong>{filteredWorkers.length}</strong>
          <span>visible aggregated worker areas</span>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="map-shell">
          <MapView
            visibleClinics={filteredClinics}
            visibleResults={filteredResults}
            visibleWorkers={filteredWorkers}
            selectedWorkerId={selectedWorkerId}
            selectedVoivodeship={selectedVoivodeship}
            selectedClinicId={selectedClinicId}
            resetSignal={resetSignal}
            onSelectWorker={setSelectedWorkerId}
            onSelectClinic={setSelectedClinicId}
          />
          <div className="data-disclaimer">
            NFZ clinic records loaded. Worker origins, simplified boundaries, and travel-time estimates remain prototype data for research demonstration.
          </div>
        </div>
        <ClinicInfoPanel
          clinicsToShow={filteredClinics}
          selectedClinicId={selectedClinicId}
          selectedWorker={selectedWorker}
          results={filteredResults}
          onSelectClinic={setSelectedClinicId}
        />
      </section>

      <section className="lower-grid">
        <Legend />
        <DataTable rows={exportRows} />
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
