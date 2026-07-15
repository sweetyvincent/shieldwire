import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.tsx';
import TiltCard from '../components/TiltCard.tsx';
import { ShieldCheck, ShieldAlert, Eye, Activity, TrendingUp } from 'lucide-react';

interface Stats {
  totalScamsFlagged: number;
  amountSavedINR: number;
  activeHotspots: number;
  networkClusters: number;
  amountSavedDisplay: string;
}

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { setTheme } = useTheme();
  const [stats, setStats] = useState<Stats>({
    totalScamsFlagged: 14382,
    amountSavedINR: 47820490,
    activeHotspots: 312,
    networkClusters: 24,
    amountSavedDisplay: '₹4.78 Cr'
  });

  // Fetch live ticking stats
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
    const interval = setInterval(fetchStats, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleRoleCardClick = (role: 'citizen' | 'officer' | 'command') => {
    if (role === 'citizen') {
      setTheme('light');
      navigate('/shield');
    } else if (role === 'officer') {
      setTheme('light');
      navigate('/currency');
    } else {
      setTheme('dark');
      navigate('/command-center');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-between bg-slate-50 dark:bg-slate-900 transition-colors duration-300 relative overflow-hidden">
      
      {/* 3D Grid Backdrop */}
      <div className="hud-grid-background opacity-70">
        <div className="perspective-wrapper">
          <div className="tilted-grid-mesh"></div>
        </div>
      </div>

      {/* Floating Glow Orbs */}
      <div className="orb-glow-teal -top-20 -left-20"></div>
      <div className="orb-glow-red -bottom-20 -right-20"></div>

      {/* Live Stat Ticker */}
      <div className="w-full bg-brand-navy dark:bg-slate-950/90 text-white py-3 border-y border-brand-teal/20 backdrop-blur-sm z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-around gap-6 text-center">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500 pulse-dot inline-block"></span>
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold font-mono">Platform Feed:</span>
            <span className="text-brand-teal font-mono font-bold text-sm tracking-wide neon-glow-teal">LIVE MONITOR ACTIVE</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-brand-teal" />
            <span className="text-sm font-mono"><strong className="text-brand-teal font-bold">{stats.totalScamsFlagged.toLocaleString()}</strong> Scams Flagged</span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <span className="text-sm font-mono"><strong className="text-emerald-400 font-bold">{stats.amountSavedDisplay}</strong> Saved (Est)</span>
          </div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-mono"><strong className="text-amber-400 font-bold">{stats.activeHotspots}</strong> Active Hotspots</span>
          </div>
        </div>
      </div>

      {/* Main Hero Content */}
      <div className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center text-center z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-navy/5 dark:bg-white/5 border border-brand-navy/10 dark:border-white/10 text-brand-navy dark:text-brand-teal mb-6 animate-pulse">
          <ShieldCheck className="h-4 w-4" />
          <span className="text-xs font-mono tracking-wider font-semibold">INDIAN CYBER SECURITY INITIATIVE</span>
        </div>

        <h1 className="font-sans text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-brand-navy dark:text-white max-w-4xl leading-tight">
          From Reactive to Predictive: <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-teal to-blue-600 dark:from-brand-teal dark:to-cyan-400 neon-glow-teal">
            AI-Powered Public Safety Intelligence
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-350 max-w-2xl leading-relaxed">
          ShieldWire empowers citizens, bank officers, and law enforcement agencies to identify, map, and interrupt cybercrime networks in real-time. Instantly check suspicious transcripts, scan banknotes, and explore geospatial intelligence.
        </p>

        {/* CTA cards grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl">
          
          {/* Citizen Card */}
          <TiltCard className="h-full">
            <div 
              onClick={() => handleRoleCardClick('citizen')}
              className="hud-panel cursor-pointer p-8 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-md flex flex-col items-center text-center h-full min-h-[300px] justify-between"
            >
              <div className="hud-bracket hud-bracket-tl"></div>
              <div className="hud-bracket hud-bracket-tr"></div>
              <div className="hud-bracket hud-bracket-bl"></div>
              <div className="hud-bracket hud-bracket-br"></div>
              
              <div className="flex flex-col items-center">
                <div className="h-14 w-14 rounded-full bg-rose-100 dark:bg-rose-950/50 text-brand-red flex items-center justify-center">
                  <ShieldAlert className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
                  I am a Citizen
                </h3>
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-405 leading-relaxed">
                  Verify suspicious WhatsApp calls, scam messages, or digital arrest threats. Get immediate risk levels and safety directions.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-teal">
                Access Citizen Shield &rarr;
              </span>
            </div>
          </TiltCard>

          {/* Bank/Field Officer Card */}
          <TiltCard className="h-full">
            <div 
              onClick={() => handleRoleCardClick('officer')}
              className="hud-panel cursor-pointer p-8 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-md flex flex-col items-center text-center h-full min-h-[300px] justify-between"
            >
              <div className="hud-bracket hud-bracket-tl"></div>
              <div className="hud-bracket hud-bracket-tr"></div>
              <div className="hud-bracket hud-bracket-bl"></div>
              <div className="hud-bracket hud-bracket-br"></div>

              <div className="flex flex-col items-center">
                <div className="h-14 w-14 rounded-full bg-cyan-100 dark:bg-cyan-950/50 text-cyan-600 flex items-center justify-center">
                  <Eye className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
                  I am a Bank/Field Officer
                </h3>
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-405 leading-relaxed">
                  Verify currency banknotes. Upload photos to scan for paper watermark, thread positioning, and microprinting authenticity.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-teal">
                Open Note Scanner &rarr;
              </span>
            </div>
          </TiltCard>

          {/* Law Enforcement Card */}
          <TiltCard className="h-full">
            <div 
              onClick={() => handleRoleCardClick('command')}
              className="hud-panel cursor-pointer p-8 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-md flex flex-col items-center text-center h-full min-h-[300px] justify-between"
            >
              <div className="hud-bracket hud-bracket-tl"></div>
              <div className="hud-bracket hud-bracket-tr"></div>
              <div className="hud-bracket hud-bracket-bl"></div>
              <div className="hud-bracket hud-bracket-br"></div>

              <div className="flex flex-col items-center">
                <div className="h-14 w-14 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center">
                  <Activity className="h-7 w-7" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
                  I am Law Enforcement
                </h3>
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-405 leading-relaxed">
                  Enter the command center. Monitor live incident heatmaps, investigate scammer bank linkages, and access Case feeds.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-teal">
                Launch Command Center &rarr;
              </span>
            </div>
          </TiltCard>

        </div>
      </div>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-xs text-slate-400 dark:text-slate-600 border-t border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 font-mono z-10">
        ShieldWire Platform &copy; 2026. National Cybercrime Prevention & Intelligence Network. Secure Connection.
      </footer>

    </div>
  );
};

export default Home;
