import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Filter, Loader2 } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

interface CrimeEvent {
  id: string;
  type: 'digital_arrest' | 'upi_fraud' | 'counterfeit' | 'other';
  lat: number;
  lng: number;
  city: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: string;
  description: string;
}

// Function to generate custom beautiful SVG icons for Leaflet markers
const createCustomIcon = (type: string, severity: string) => {
  let color = '#EF4444'; // default red
  if (type === 'upi_fraud') color = '#F59E0B'; // orange
  else if (type === 'counterfeit') color = '#8B5CF6'; // violet
  else if (type === 'other') color = '#64748B'; // slate

  const svgHtml = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="34" height="34" style="filter: drop-shadow(0px 2px 4px rgba(0,0,0,0.3));">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
    ${severity === 'high' ? '<span class="absolute -top-1 -right-1 flex h-3 w-3"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span class="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>' : ''}
  `;

  return L.divIcon({
    html: `<div class="relative">${svgHtml}</div>`,
    className: 'custom-leaflet-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -30]
  });
};

const STATIC_FALLBACK_EVENTS: CrimeEvent[] = [
  { id: 'evt-1', type: 'digital_arrest', lat: 19.0760, lng: 72.8777, city: 'Mumbai', severity: 'high', timestamp: '2026-07-15T10:30:00Z', description: 'Senior citizen defrauded of ₹45 Lakhs by scammers posing as CBI officials threatening immediate arrest over fake drug package.' },
  { id: 'evt-2', type: 'upi_fraud', lat: 28.7041, lng: 77.1025, city: 'Delhi', severity: 'medium', timestamp: '2026-07-14T14:20:00Z', description: 'Phishing scam involving fake electricity bill payment requests via UPI links. Multiple victims reported in Dwarka.' },
  { id: 'evt-3', type: 'counterfeit', lat: 12.9716, lng: 77.5946, city: 'Bengaluru', severity: 'high', timestamp: '2026-07-15T09:15:00Z', description: 'Counterfeit detection squad seized ₹5.2 Lakhs in high-quality fake ₹500 notes from a retail distribution agent near Majestic.' },
  { id: 'evt-4', type: 'digital_arrest', lat: 17.3850, lng: 78.4867, city: 'Hyderabad', severity: 'high', timestamp: '2026-07-13T17:45:00Z', description: 'IT professional forced into a 36-hour "digital arrest" via Skype, coerced into transferring ₹12 Lakhs to dummy accounts.' },
  { id: 'evt-5', type: 'upi_fraud', lat: 18.5204, lng: 73.8567, city: 'Pune', severity: 'low', timestamp: '2026-07-12T11:00:00Z', description: 'Fake OLX buyer QR code scam. Victim lost ₹25,000 trying to receive payment for a listed washing machine.' },
  { id: 'evt-6', type: 'other', lat: 26.9124, lng: 75.7873, city: 'Jaipur', severity: 'medium', timestamp: '2026-07-14T08:00:00Z', description: 'Part-time job telegram scam. Victims promised high returns for liking YouTube videos, then forced into task deposits.' },
  { id: 'evt-7', type: 'counterfeit', lat: 22.5726, lng: 88.3639, city: 'Kolkata', severity: 'medium', timestamp: '2026-07-11T13:40:00Z', description: 'Bank teller flagged three suspicious ₹500 notes with missing micro-print and identical serial numbers.' },
  { id: 'evt-8', type: 'digital_arrest', lat: 26.8467, lng: 80.9462, city: 'Lucknow', severity: 'high', timestamp: '2026-07-15T15:00:00Z', description: 'Retired professor targeted by fake TRAI helpline impersonators claiming his Aadhaar was used for illegal SIM cards.' },
  { id: 'evt-9', type: 'upi_fraud', lat: 23.0225, lng: 72.5714, city: 'Ahmedabad', severity: 'medium', timestamp: '2026-07-10T16:50:00Z', description: 'Scammer sent ₹10 via UPI to establish trust, then sent a fake "money received" screenshot request to reverse ₹15,000.' },
  { id: 'evt-10', type: 'digital_arrest', lat: 30.7333, lng: 76.7794, city: 'Chandigarh', severity: 'high', timestamp: '2026-07-13T10:10:00Z', description: 'Digital arrest attempt targeting a local businesswoman. Scammers posed as Mumbai Police Customs Division.' }
];

const CrimeMap: React.FC = () => {
  const [events, setEvents] = useState<CrimeEvent[]>([]);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  // Fetch crime events from API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const res = await fetch(`./api/crime-events?type=${selectedType}&severity=${selectedSeverity}`);
        if (res.ok) {
          const data = await res.json();
          setEvents(data);
        } else {
          throw new Error('API request failed');
        }
      } catch (err) {
        console.warn('Failed to fetch crime events, loading static fallback:', err);
        const filtered = STATIC_FALLBACK_EVENTS.filter(e => {
          if (selectedType !== 'all' && e.type !== selectedType) return false;
          if (selectedSeverity !== 'all' && e.severity !== selectedSeverity) return false;
          return true;
        });
        setEvents(filtered);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [selectedType, selectedSeverity]);

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-450 border-red-200';
      case 'medium':
        return 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-450 border-amber-200';
      case 'low':
        return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-450 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getEventTypeLabel = (type: string) => {
    return type.toUpperCase().replace('_', ' ');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Page Header */}
      <div className="mb-6">
        <h2 className="font-sans text-3xl font-bold tracking-tight text-brand-navy dark:text-white">
          Geospatial Crime Pattern Map
        </h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Geospatial visualization of recent cybercrime occurrences and counterfeit seizures across key municipal sectors in India.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Sidebar Filters (Left 1 col) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
              <Filter className="h-5 w-5 text-brand-teal" />
              <h3 className="text-md font-bold text-slate-900 dark:text-white">
                Map Control Unit
              </h3>
            </div>

            {/* Filter by Type */}
            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Incident Typology
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="all">All Incidents</option>
                <option value="digital_arrest">Digital Arrest Scams</option>
                <option value="upi_fraud">UPI & Wallet Fraud</option>
                <option value="counterfeit">Counterfeit Seizures</option>
                <option value="other">Other Cyber Crimes</option>
              </select>
            </div>

            {/* Filter by Severity */}
            <div>
              <label className="block text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Threat Severity
              </label>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="all">All Severities</option>
                <option value="high">Critical / High</option>
                <option value="medium">Medium</option>
                <option value="low">Low Risk</option>
              </select>
            </div>

            {/* Incident Summary Card */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-500 space-y-2 font-mono">
              <div className="flex justify-between">
                <span>Active Incidents:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{events.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Critical Threats:</span>
                <span className="font-bold text-brand-red">
                  {events.filter(e => e.severity === 'high').length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Map Panel (Right 3 cols) */}
        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm h-[550px] relative z-10">
            {loading ? (
              <div className="h-full w-full flex flex-col items-center justify-center text-slate-450 dark:text-slate-500 bg-slate-50 dark:bg-slate-950">
                <Loader2 className="h-8 w-8 animate-spin text-brand-teal mb-2" />
                <p className="text-sm font-mono">Plotting intelligence pins...</p>
              </div>
            ) : (
              <MapContainer
                center={[20.5937, 78.9629]} // Centered on India
                zoom={5}
                className="w-full h-full"
                scrollWheelZoom={true}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {events.map((event) => (
                  <Marker
                    key={event.id}
                    position={[event.lat, event.lng]}
                    icon={createCustomIcon(event.type, event.severity)}
                  >
                    <Popup>
                      <div className="p-1 max-w-[240px] font-sans">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded border ${getSeverityBadge(event.severity)}`}>
                            {event.severity.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {event.city}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-tight mb-1">
                          {getEventTypeLabel(event.type)}
                        </h4>
                        <p className="text-[11px] text-slate-650 dark:text-slate-300 leading-normal mb-2">
                          {event.description}
                        </p>
                        <div className="text-[9px] text-slate-400 font-mono">
                          Reported: {new Date(event.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default CrimeMap;
