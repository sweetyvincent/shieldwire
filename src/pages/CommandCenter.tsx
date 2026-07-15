import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext.tsx';
import TiltCard from '../components/TiltCard.tsx';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import { Activity, ShieldAlert, ShieldX, TrendingUp, AlertCircle, MapPin, Network, ArrowRight } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

interface Stats {
  totalScamsFlagged: number;
  amountSavedINR: number;
  activeHotspots: number;
  networkClusters: number;
  amountSavedDisplay: string;
}

interface AlertFeedItem {
  id: string;
  timestamp: string;
  city: string;
  type: string;
  message: string;
  amount?: string;
  severity: 'high' | 'medium';
}

const MOCK_STREAM_ALERTS: Omit<AlertFeedItem, 'id' | 'timestamp'>[] = [
  { city: 'Mumbai', type: 'digital_arrest', message: 'Fake CBI officer call intercepted. Threat neutralized.', severity: 'high' },
  { city: 'Hyderabad', type: 'upi_fraud', message: 'UPI QR code scam flagged on HDFC merchant portal.', amount: '₹45,000', severity: 'medium' },
  { city: 'Delhi', type: 'digital_arrest', message: 'Fake FedEx Customs threat reported in Dwarka Sector 12.', severity: 'high' },
  { city: 'Bengaluru', type: 'counterfeit', message: 'FICN ₹500 batch detected at retail counter near Majestic.', amount: '₹15,000', severity: 'high' },
  { city: 'Pune', type: 'upi_fraud', message: 'Double-debit cashback refund link blocked by ShieldWire DNS.', amount: '₹12,000', severity: 'medium' },
  { city: 'Jaipur', type: 'digital_arrest', message: 'TRAI SIM-card disconnection threat flagged by citizen.', severity: 'high' },
  { city: 'Lucknow', type: 'other', message: 'Telegram online video task job deposit ring active.', severity: 'medium' },
  { city: 'Kolkata', type: 'counterfeit', message: 'Suspicious watermark note identified at private bank branch.', amount: '₹3,500', severity: 'medium' }
];

const miniMapIcon = L.divIcon({
  html: `<div class="h-3 w-3 rounded-full bg-red-500 pulse-dot border border-white"></div>`,
  className: 'mini-map-pulse-marker',
  iconSize: [12, 12]
});

const CommandCenter: React.FC = () => {
  const { setTheme } = useTheme();
  
  // Force dark mode on mounting command center
  useEffect(() => {
    setTheme('dark');
  }, [setTheme]);

  const [stats, setStats] = useState<Stats>({
    totalScamsFlagged: 14382,
    amountSavedINR: 47820490,
    activeHotspots: 312,
    networkClusters: 24,
    amountSavedDisplay: '₹4.78 Cr'
  });

  const [alerts, setAlerts] = useState<AlertFeedItem[]>([
    { id: '1', timestamp: new Date(Date.now() - 5000).toISOString(), city: 'Mumbai', type: 'digital_arrest', message: 'Fake CBI video call intercepted in Colaba.', severity: 'high' },
    { id: '2', timestamp: new Date(Date.now() - 15000).toISOString(), city: 'Delhi', type: 'upi_fraud', message: 'QR Code merchant phishing link flagged.', severity: 'medium' },
    { id: '3', timestamp: new Date(Date.now() - 32000).toISOString(), city: 'Bengaluru', type: 'counterfeit', message: 'Fake ₹500 note reported at private banking kiosk.', severity: 'high' }
  ]);

  // Fetch live statistics
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('./api/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        } else {
          throw new Error('API failed');
        }
      } catch (err) {
        console.warn('Failed to fetch live stats, running local tick:', err);
        setStats((prev) => {
          const totalScamsFlagged = prev.totalScamsFlagged + Math.floor(Math.random() * 2);
          const amountSavedINR = prev.amountSavedINR + Math.floor(Math.random() * 18000) + 2000;
          return {
            ...prev,
            totalScamsFlagged,
            amountSavedINR,
            amountSavedDisplay: `₹${(amountSavedINR / 10000000).toFixed(2)} Cr`
          };
        });
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  // Tick simulated alerts onto stream
  useEffect(() => {
    const interval = setInterval(() => {
      const randomAlert = MOCK_STREAM_ALERTS[Math.floor(Math.random() * MOCK_STREAM_ALERTS.length)];
      const newAlert: AlertFeedItem = {
        ...randomAlert,
        id: `alert-${Date.now()}`,
        timestamp: new Date().toISOString()
      };
      setAlerts((prev) => [newAlert, ...prev.slice(0, 7)]);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-brand-darkbg text-slate-150 p-6 sm:p-8 space-y-8 font-mono relative overflow-hidden">
      
      {/* 3D Perspective HUD Grid */}
      <div className="hud-grid-background opacity-45">
        <div className="perspective-wrapper">
          <div className="tilted-grid-mesh"></div>
        </div>
      </div>

      {/* Floating Tactical Orbs */}
      <div className="orb-glow-teal -top-40 -left-40"></div>
      <div className="orb-glow-red -bottom-40 -right-40"></div>

      {/* Dashboard Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
            <span className="h-2.5 w-2.5 rounded-full bg-red-600 absolute"></span>
            <span className="text-xs uppercase tracking-wider text-red-500 font-bold ml-2">LIVE threat monitoring terminal</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white mt-1">
            CYBERCRIME OPERATIONS CELL
          </h2>
        </div>
        
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-right backdrop-blur-md">
          <span className="text-[10px] text-slate-500 block">SYSTEM INTEGRITY INDEX</span>
          <span className="text-brand-teal text-sm font-bold">99.84% OPERATIONAL</span>
        </div>
      </div>

      {/* KPI Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        
        {/* Alerts Flagged */}
        <TiltCard maxRotation={8} glowOpacity={0.12}>
          <div className="hud-panel glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between h-full min-h-[110px]">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Scams Flagged</span>
              <span className="text-2xl font-bold text-white mt-1 block">
                {stats.totalScamsFlagged.toLocaleString()}
              </span>
              <span className="text-[9px] text-brand-teal mt-1 block">+12 in past hr</span>
            </div>
            <div className="p-3 bg-red-950/40 text-brand-red rounded-xl border border-red-500/20">
              <ShieldAlert className="h-6 w-6" />
            </div>
          </div>
        </TiltCard>

        {/* Amount Saved */}
        <TiltCard maxRotation={8} glowOpacity={0.12}>
          <div className="hud-panel glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between h-full min-h-[110px]">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Estimated Protected Funds</span>
              <span className="text-2xl font-bold text-emerald-450 mt-1 block font-sans">
                {stats.amountSavedDisplay}
              </span>
              <span className="text-[9px] text-emerald-500 mt-1 block">Prevented Losses</span>
            </div>
            <div className="p-3 bg-emerald-950/40 text-emerald-500 rounded-xl border border-emerald-500/20">
              <TrendingUp className="h-6 w-6" />
            </div>
          </div>
        </TiltCard>

        {/* Hotspots */}
        <TiltCard maxRotation={8} glowOpacity={0.12}>
          <div className="hud-panel glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between h-full min-h-[110px]">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Active Hotspots</span>
              <span className="text-2xl font-bold text-amber-450 mt-1 block">
                {stats.activeHotspots}
              </span>
              <span className="text-[9px] text-amber-500 mt-1 block">Municipal Sectors</span>
            </div>
            <div className="p-3 bg-amber-950/40 text-amber-500 rounded-xl border border-amber-500/20">
              <MapPin className="h-6 w-6" />
            </div>
          </div>
        </TiltCard>

        {/* Network Clusters */}
        <TiltCard maxRotation={8} glowOpacity={0.12}>
          <div className="hud-panel glass-panel p-5 rounded-2xl border border-slate-800 flex items-center justify-between h-full min-h-[110px]">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-bold block">Network Clusters</span>
              <span className="text-2xl font-bold text-violet-450 mt-1 block">
                {stats.networkClusters}
              </span>
              <span className="text-[9px] text-violet-500 mt-1 block">Identified Rings</span>
            </div>
            <div className="p-3 bg-violet-950/40 text-violet-500 rounded-xl border border-violet-500/20">
              <Network className="h-6 w-6" />
            </div>
          </div>
        </TiltCard>

      </div>

      {/* Main Grid: Map & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        
        {/* Left 2 Cols: Mini Map & Network Cluster List */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Mini Geospatial Map */}
          <div className="hud-panel glass-panel rounded-2xl border border-slate-800 overflow-hidden">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-teal" />
                <span className="text-xs font-bold uppercase text-white">Geospatial Threat Tracking Map</span>
              </div>
              <a href="#/crime-map" className="text-[10px] font-bold text-brand-teal hover:underline flex items-center gap-0.5">
                <span>View Full Map</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>
            
            <div className="h-[280px]">
              <MapContainer
                center={[20.5937, 78.9629]}
                zoom={4}
                className="w-full h-full mini-map-container"
                zoomControl={false}
                attributionControl={false}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[19.0760, 72.8777]} icon={miniMapIcon} />
                <Marker position={[28.7041, 77.1025]} icon={miniMapIcon} />
                <Marker position={[12.9716, 77.5946]} icon={miniMapIcon} />
                <Marker position={[17.3850, 78.4867]} icon={miniMapIcon} />
              </MapContainer>
            </div>
          </div>

          {/* Network Clusters List */}
          <div className="hud-panel glass-panel p-6 rounded-2xl border border-slate-800">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Network className="h-4 w-4 text-brand-teal" />
                <span className="text-xs font-bold uppercase text-white">Suspected Scam Ring Intelligence</span>
              </div>
              <a href="#/network-graph" className="text-[10px] font-bold text-brand-teal hover:underline flex items-center gap-0.5">
                <span>Investigate Linkages</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-brand-teal block">Cluster A — Fake CBI Digital Arrest</span>
                  <span className="text-[10px] text-slate-500">7 Connected phone/IMEI nodes • Mumbai-NCR origin</span>
                </div>
                <span className="px-2 py-0.5 bg-red-950/50 text-brand-red border border-red-500/20 font-bold rounded">95% RISK</span>
              </div>

              <div className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-brand-teal block">Cluster B — UPI Refund Phishing Network</span>
                  <span className="text-[10px] text-slate-500">6 Connected VPAs/mule nodes • Jamtara-Bharatpur origin</span>
                </div>
                <span className="px-2 py-0.5 bg-amber-950/50 text-amber-500 border border-amber-500/20 font-bold rounded">92% RISK</span>
              </div>

              <div className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-brand-teal block">Cluster C — FICN Distribution Ring</span>
                  <span className="text-[10px] text-slate-500">5 Connected device/bank nodes • Malda-Kolkata node</span>
                </div>
                <span className="px-2 py-0.5 bg-violet-950/50 text-violet-400 border border-violet-500/20 font-bold rounded">91% RISK</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right 1 Col: Live Alert Stream Feed */}
        <div className="lg:col-span-1">
          <div className="hud-panel glass-panel p-6 rounded-2xl border border-slate-800 h-full flex flex-col justify-between max-h-[580px]">
            <div className="hud-bracket hud-bracket-tl"></div>
            <div className="hud-bracket hud-bracket-tr"></div>
            <div className="hud-bracket hud-bracket-bl"></div>
            <div className="hud-bracket hud-bracket-br"></div>
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-brand-teal" />
                  <span className="text-xs font-bold uppercase text-white">Live Threat Stream</span>
                </div>
                <span className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-[9px] text-slate-400 font-bold rounded">
                  FEED: 8s
                </span>
              </div>

              {/* Alerts List */}
              <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
                {alerts.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border text-left bg-slate-950/40 transition-all duration-300 ${
                      item.severity === 'high' ? 'border-red-950 hover:border-red-900' : 'border-slate-850 hover:border-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[9px] text-slate-500 font-bold mb-1">
                      <span className="text-slate-450 uppercase">{item.city}</span>
                      <span>
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mt-1">
                      {item.severity === 'high' ? (
                        <ShieldX className="h-3.5 w-3.5 text-brand-red shrink-0" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      )}
                      <span className="text-[10px] font-bold text-slate-350 uppercase">
                        {item.type.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-400 leading-normal">
                      {item.message}
                    </p>

                    {item.amount && (
                      <div className="mt-2 text-right">
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/30 px-1.5 py-0.5 rounded border border-emerald-950">
                          {item.amount} Target
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="text-[9px] text-slate-500 font-mono text-center pt-3 border-t border-slate-850 mt-4">
              SECURE DECRYPT PORT: 8402 // ENCRYPT ACTIVE
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default CommandCenter;
