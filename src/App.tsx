import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.tsx';
import Navbar from './components/Navbar.tsx';
import Home from './pages/Home.tsx';
import FraudShield from './pages/FraudShield.tsx';
import CurrencyScanner from './pages/CurrencyScanner.tsx';
import NetworkGraph from './pages/NetworkGraph.tsx';
import CrimeMap from './pages/CrimeMap.tsx';
import CommandCenter from './pages/CommandCenter.tsx';
import Report from './pages/Report.tsx';

const AppContent: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-brand-darkbg text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <Navbar />
      <main className="transition-colors duration-300">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shield" element={<FraudShield />} />
          <Route path="/currency" element={<CurrencyScanner />} />
          <Route path="/network-graph" element={<NetworkGraph />} />
          <Route path="/crime-map" element={<CrimeMap />} />
          <Route path="/command-center" element={<CommandCenter />} />
          <Route path="/report" element={<Report />} />
        </Routes>
      </main>
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
}

export default App;
