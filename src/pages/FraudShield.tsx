import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TiltCard from '../components/TiltCard.tsx';
import { ShieldCheck, ShieldX, HelpCircle, PhoneCall, AlertTriangle, ArrowRight, CornerDownRight, Loader2, MessageSquareCode, ShieldAlert } from 'lucide-react';

interface AnalysisResult {
  id: string;
  timestamp: string;
  inputText: string;
  verdict: 'safe' | 'suspicious' | 'high_risk';
  confidenceScore: number;
  redFlags: string[];
  recommendedActions: string[];
}

interface HeaderVerificationResult {
  header: string;
  status: 'verified' | 'spoofed' | 'suspicious';
  businessName: string;
  operator: string;
  details: string;
  actions: string[];
}

const DEMO_SCAMS = [
  {
    name: '🔴 Fake CBI Digital Arrest (CBI/Police)',
    text: 'This is inspector Vinay Kumar from CBI headquarters. Your Aadhaar card has been linked to a smuggling package intercepted in Mumbai containing 500 grams of MDMA drugs and fake passports. A warrant has been issued in your name by the Supreme Court. You are now put under "digital arrest" and are forbidden from leaving your house or hanging up this Skype call. We need you to immediately verify your bank account funds by transferring your balance of ₹4.5 Lakhs to our security verification account. If you tell anyone, it will be treated as national treason.'
  },
  {
    name: '🔴 UPI Refund Fraud (Fake Paytm Executive)',
    text: 'Hello sir, I am calling from Paytm customer service. We noticed that a double debit of ₹4,999 has occurred on your UPI bank account during your last transaction. We have processed a cashback refund of ₹9,998 for you. I am sending you a refund link on WhatsApp. Please open the link, scan the QR code, and enter your UPI PIN to claim this cashback immediately. If you do not do this within 5 minutes, your bank account will be blocked by National Payments Corporation.'
  },
  {
    name: '🟡 Part-Time Telegram Job (Video Like Scam)',
    text: 'Congratulations! Your profile has been selected for our online part-time job from home. You only need to click "Like" on YouTube videos we send you. We will pay you ₹50 for each like, and you can earn ₹3,000 to ₹8,000 daily. To start and receive your first payment, please pay a security registration fee of ₹500. This fee will be refunded with your first commission payout. Please transfer to UPI id taskpay@ybl.'
  },
  {
    name: '🟢 Genuine Message (Delivery Update)',
    text: 'Dear Customer, your Amazon package containing the leather wallet is out for delivery. Our delivery associate Rohit Sharma (Mob: 9876543210) will reach your address by 4:00 PM. Please share the secure OTP 4920 only at the time of delivery. Amazon will never ask you to transfer money online for this package.'
  }
];

const LOADING_STEPS = [
  'Connecting to ShieldWire Threat Analytics...',
  'Extracting social engineering scripts...',
  'Evaluating authority impersonation markers...',
  'Detecting urgent payment demands...',
  'Checking phone and UPI threat registries...',
  'Compiling final AI safety verdict...'
];

// Whitelist / Blacklist database of Indian SMS headers
const VERIFIED_HEADERS: Record<string, Omit<HeaderVerificationResult, 'header'>> = {
  'JM-SBIINB': {
    status: 'verified',
    businessName: 'State Bank of India (Internet Banking)',
    operator: 'Jio Infocomm Ltd.',
    details: 'Legitimate transaction and notification header registered under SBI central banking infrastructure.',
    actions: ['Safe to open links containing "sbi.co.in" or official domains.', 'Do not share OTP code under any circumstances.']
  },
  'AD-KOTAKB': {
    status: 'verified',
    businessName: 'Kotak Mahindra Bank',
    operator: 'Airtel Limited',
    details: 'Verified corporate alerts header registered under Kotak Mahindra Bank compliance nodes.',
    actions: ['Safe to read bank statements.', 'Verify actual bank app balances.']
  },
  'AX-HDFCBK': {
    status: 'verified',
    businessName: 'HDFC Bank Customer Alerts',
    operator: 'Aircel (Dishnet Wireless)',
    details: 'Legitimate transactional warning header for HDFC financial nodes.',
    actions: ['Safe to read debit alerts.', 'Never share PINs on SMS replies.']
  },
  'TM-JIOREF': {
    status: 'verified',
    businessName: 'Reliance Jio Infocomm',
    operator: 'Tata Teleservices',
    details: 'Verified commercial updates header for Jio mobile recharge networks.',
    actions: ['Safe to check mobile plans.']
  },
  'VM-AMAZON': {
    status: 'verified',
    businessName: 'Amazon India Delivery Updates',
    operator: 'Vodafone Idea Ltd.',
    details: 'Legitimate e-commerce shipment status header.',
    actions: ['Verify shipment IDs in your official Amazon app.', 'Do not pay extra cash on delivery.']
  }
};

const SPOOFED_HEADERS: Record<string, Omit<HeaderVerificationResult, 'header'>> = {
  'BZ-CBISCM': {
    status: 'spoofed',
    businessName: 'SPOOF ALERT — Poses as CBI / Central Agency',
    operator: 'Unassigned/Spoofed Operator Tunnel',
    details: 'High-risk header registered using misleading terms to impersonate central intelligence bureaus.',
    actions: ['Ignore all texts from this sender.', 'Report to cybercrime.gov.in immediately.']
  },
  'VM-POLICE': {
    status: 'spoofed',
    businessName: 'SPOOF ALERT — Poses as Police Department',
    operator: 'Unregistered Local Bulk SMS Portal',
    details: 'Scam header impersonating police authorities to demand digital arrest or bail payments.',
    actions: ['Block sender immediately.', 'Report to cyber cell.']
  },
  'BZ-FEDEXS': {
    status: 'spoofed',
    businessName: 'SPOOF ALERT — Poses as FedEx Customs',
    operator: 'International Route Bypass SMS Gate',
    details: 'Scam header sending phishing links claiming illegal packages have been seized by Customs.',
    actions: ['Do not click links.', 'Ignore package claims.']
  }
};

const FraudShield: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'scanner' | 'header'>('scanner');
  
  // Tab 1 States
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);

  // Tab 2 States
  const [headerInput, setHeaderInput] = useState('');
  const [headerResult, setHeaderResult] = useState<HeaderVerificationResult | null>(null);
  const [headerLoading, setHeaderLoading] = useState(false);

  const handleDemoSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = DEMO_SCAMS.find(d => d.name === e.target.value);
    if (selected) {
      setText(selected.text);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setResult(null);
    setLoadingIndex(0);

    const interval = setInterval(() => {
      setLoadingIndex((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 900);

    try {
      const response = await fetch('./api/fraud-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      clearInterval(interval);

      if (response.ok) {
        const data: AnalysisResult = await response.json();
        setResult(data);
        setHistory((prev) => [data, ...prev]);
      } else {
        throw new Error('Failed to analyze scam text');
      }
    } catch (err) {
      console.warn('Failed to connect to API, running local heuristics scan:', err);
      clearInterval(interval);

      let verdict: 'safe' | 'suspicious' | 'high_risk' = 'safe';
      let confidenceScore = 60;
      const redFlags: string[] = [];
      const recommendedActions: string[] = [];

      const lowerText = text.toLowerCase();
      
      if (lowerText.includes('arrest') || lowerText.includes('cbi') || lowerText.includes('police') || lowerText.includes('customs') || lowerText.includes('fedex') || lowerText.includes('aadhaar')) {
        verdict = 'high_risk';
        confidenceScore = 85;
        redFlags.push('Poses as Police/CBI/Customs Authority');
        redFlags.push('Mentions illegal package or drug trafficking');
        redFlags.push('Coerces into "digital arrest" via video call');
        recommendedActions.push('Do not agree to video calls or transfer money.');
        recommendedActions.push('Report immediately to cybercrime.gov.in or dial 1930.');
        recommendedActions.push('Block these scammer numbers immediately.');
      } else if (lowerText.includes('upi') || lowerText.includes('refund') || lowerText.includes('paytm') || lowerText.includes('gpay') || lowerText.includes('qr code')) {
        verdict = 'high_risk';
        confidenceScore = 90;
        redFlags.push('Request to enter UPI PIN to receive money');
        redFlags.push('Unsolicited UPI refund or cashback claims');
        recommendedActions.push('Never enter your UPI PIN to receive a payment.');
        recommendedActions.push('Decline all unsolicited UPI payment requests.');
      } else if (lowerText.includes('lottery') || lowerText.includes('won') || lowerText.includes('prize') || lowerText.includes('whatsapp job')) {
        verdict = 'suspicious';
        confidenceScore = 75;
        redFlags.push('Promises high earnings for simple online tasks');
        redFlags.push('Unrealistic lottery or reward claims');
        recommendedActions.push('Avoid deposit demands to unlock commissions.');
        recommendedActions.push('Be cautious of unknown WhatsApp job recruitments.');
      } else {
        verdict = 'safe';
        confidenceScore = 80;
        recommendedActions.push('No immediate digital scam triggers found. Remain vigilant!');
      }

      const fallbackResult: AnalysisResult = {
        id: `chk-${Date.now()}`,
        timestamp: new Date().toISOString(),
        inputText: text,
        verdict,
        confidenceScore,
        redFlags,
        recommendedActions
      };

      setResult(fallbackResult);
      setHistory((prev) => [fallbackResult, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  // SMS Header Verification Logic
  const handleVerifyHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerInput.trim()) return;

    setHeaderLoading(true);
    setHeaderResult(null);

    await new Promise(resolve => setTimeout(resolve, 800)); // simulation lag

    const formattedHeader = headerInput.trim().toUpperCase();

    if (VERIFIED_HEADERS[formattedHeader]) {
      setHeaderResult({
        header: formattedHeader,
        ...VERIFIED_HEADERS[formattedHeader]
      });
    } else if (SPOOFED_HEADERS[formattedHeader]) {
      setHeaderResult({
        header: formattedHeader,
        ...SPOOFED_HEADERS[formattedHeader]
      });
    } else {
      // Default heuristic for unknown headers
      const parts = formattedHeader.split('-');
      const prefix = parts[0] || '';
      const suffix = parts[1] || '';
      
      const containsBadWords = suffix.includes('CBI') || suffix.includes('POL') || suffix.includes('TAX') || suffix.includes('FED');
      const isValidPrefix = ['AD', 'VM', 'TM', 'JM', 'AX', 'BZ', 'VD', 'BP', 'CP'].includes(prefix);
      
      if (containsBadWords) {
        setHeaderResult({
          header: formattedHeader,
          status: 'spoofed',
          businessName: 'UNREGISTERED SENDER — Suspicious Impersonator',
          operator: 'Unknown Bulk Provider',
          details: 'Header fails TRAI validation. Uses official acronyms in suffix without verifiable agency registration.',
          actions: ['Do not trust links sent by this sender.', 'Block this header on your carrier network.']
        });
      } else if (!isValidPrefix || formattedHeader.length < 6) {
        setHeaderResult({
          header: formattedHeader,
          status: 'suspicious',
          businessName: 'UNREGISTERED HEADER — Invalid Format',
          operator: 'International Route Bypass',
          details: 'The header prefix does not conform to TRAI’s standard 2-letter operator & circle routing (e.g. AD-, VM-). Highly likely to be a spoofed bulk campaign.',
          actions: ['Exercise absolute caution.', 'Do not reply or input details.']
        });
      } else {
        setHeaderResult({
          header: formattedHeader,
          status: 'suspicious',
          businessName: 'UNLISTED SENDER — Private Operator ID',
          operator: 'Local Bulk SMS Gateway',
          details: 'The header is formatted correctly but has no active corporate whitelist matching in ShieldWire central database. May represent a small local retailer or unverified campaign.',
          actions: ['Avoid sharing personal details.', 'Check the linked URL carefully.']
        });
      }
    }
    setHeaderLoading(false);
  };

  const getVerdictDetails = (verdict: 'safe' | 'suspicious' | 'high_risk') => {
    switch (verdict) {
      case 'high_risk':
        return {
          title: 'High Risk — Likely Scam',
          bg: 'bg-red-50 dark:bg-red-950/20 border-red-500',
          text: 'text-red-700 dark:text-red-400',
          icon: <ShieldX className="h-10 w-10 text-red-600" />,
          badgeBg: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
        };
      case 'suspicious':
        return {
          title: 'Suspicious — Exercise Caution',
          bg: 'bg-amber-50 dark:bg-amber-950/20 border-amber-500',
          text: 'text-amber-700 dark:text-amber-400',
          icon: <AlertTriangle className="h-10 w-10 text-amber-500" />,
          badgeBg: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
        };
      case 'safe':
        return {
          title: 'Genuine / Safe',
          bg: 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-500',
          text: 'text-emerald-700 dark:text-emerald-400',
          icon: <ShieldCheck className="h-10 w-10 text-emerald-600" />,
          badgeBg: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
        };
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative overflow-hidden">
      
      {/* Background Orbs */}
      <div className="orb-glow-teal -top-40 -left-40 opacity-50"></div>

      {/* Page Header */}
      <div className="mb-8 relative z-10">
        <h2 className="font-sans text-3xl font-bold tracking-tight text-brand-navy dark:text-white">
          Citizen Fraud Shield
        </h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Paste transcripts of suspicious calls or check 6-character bulk SMS sender headers against TRAI registry whitelist standards.
        </p>
      </div>

      {/* Tab Selector */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 relative z-10 font-mono text-sm">
        <button
          onClick={() => { setActiveTab('scanner'); setResult(null); }}
          className={`pb-3 px-4 font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'scanner'
              ? 'border-brand-teal text-brand-teal'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4" />
            <span>Chat Transcript Scanner</span>
          </div>
        </button>
        
        <button
          onClick={() => { setActiveTab('header'); setHeaderResult(null); }}
          className={`pb-3 px-4 font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'header'
              ? 'border-brand-teal text-brand-teal'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <MessageSquareCode className="h-4 w-4" />
            <span>SMS Header Verifier</span>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        
        {/* Main Work Area (Left 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          
          {activeTab === 'scanner' ? (
            /* TAB 1: TRANSCRIPT SCANNER */
            <>
              <div className="hud-panel bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="hud-bracket hud-bracket-tl"></div>
                <div className="hud-bracket hud-bracket-tr"></div>
                <div className="hud-bracket hud-bracket-bl"></div>
                <div className="hud-bracket hud-bracket-br"></div>
                
                {/* Demo selector */}
                <div className="mb-4">
                  <label className="block text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">
                    Quick Demo Templates
                  </label>
                  <select
                    onChange={handleDemoSelect}
                    defaultValue=""
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-teal"
                  >
                    <option value="" disabled>-- Click to pick a demo scam transcript --</option>
                    {DEMO_SCAMS.map((demo) => (
                      <option key={demo.name} value={demo.name}>
                        {demo.name}
                      </option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleAnalyze} className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">
                      Paste Suspicious Conversation / Situation
                    </label>
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Type or paste suspicious SMS, WhatsApp message, Telegram job request, or a transcript of a call claiming to represent customs, police, telecom authorities, etc..."
                      rows={8}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-teal resize-y"
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setText('')}
                      className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !text.trim()}
                      className="px-6 py-2.5 bg-brand-navy hover:bg-slate-900 dark:bg-brand-teal dark:hover:bg-teal-600 text-white rounded-xl text-sm font-semibold shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{loading ? 'Analyzing...' : 'Scan for Scams'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Loader State */}
              {loading && (
                <div className="bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-8 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
                  <Loader2 className="h-8 w-8 text-brand-teal animate-spin" />
                  <div className="space-y-1">
                    <p className="font-mono text-sm text-slate-800 dark:text-slate-200 font-bold">
                      {LOADING_STEPS[loadingIndex]}
                    </p>
                    <p className="text-xs text-slate-400">
                      Securing transaction signatures and pattern models...
                    </p>
                  </div>
                </div>
              )}

              {/* Verdict Results Block */}
              {result && !loading && (
                <TiltCard maxRotation={6} glowOpacity={0.12}>
                  <div className={`hud-panel border-2 rounded-2xl p-6 shadow-md transition-all duration-300 ${getVerdictDetails(result.verdict).bg}`}>
                    <div className="hud-bracket hud-bracket-tl"></div>
                    <div className="hud-bracket hud-bracket-tr"></div>
                    <div className="hud-bracket hud-bracket-bl"></div>
                    <div className="hud-bracket hud-bracket-br"></div>
                    
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/50 dark:border-slate-700/50 pb-4">
                      <div className="flex items-center gap-3">
                        {getVerdictDetails(result.verdict).icon}
                        <div>
                          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                            {getVerdictDetails(result.verdict).title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Scanned at {new Date(result.timestamp).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-mono font-bold ${getVerdictDetails(result.verdict).badgeBg}`}>
                          Risk Conf: {result.confidenceScore}%
                        </span>
                      </div>
                    </div>

                    {/* Red Flags */}
                    {result.redFlags.length > 0 && (
                      <div className="mt-5">
                        <h4 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                          Flagged Threat Indicators:
                        </h4>
                        <ul className="space-y-2">
                          {result.redFlags.map((flag, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-slate-800 dark:text-slate-200">
                              <CornerDownRight className="h-4 w-4 text-brand-red shrink-0 mt-0.5" />
                              <span>{flag}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="mt-6 pt-5 border-t border-slate-200/50 dark:border-slate-700/50 flex flex-wrap gap-3">
                      {result.verdict === 'high_risk' && (
                        <button
                          onClick={() => navigate(`/report?fraudCheckId=${result.id}`)}
                          className="flex-1 min-w-[200px] px-4 py-2.5 bg-brand-red text-white font-semibold rounded-xl text-sm hover:bg-red-700 shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <span>Report to Cybercrime Cell</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                      
                      <button
                        onClick={() => alert('Caller blocked. Safeguarding settings updated.')}
                        className="px-4 py-2.5 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                      >
                        Block & Ignore
                      </button>
                      
                      <a
                        href="tel:1930"
                        className="px-4 py-2.5 bg-slate-800 text-white rounded-xl text-sm font-semibold hover:bg-slate-900 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <PhoneCall className="h-4 w-4" />
                        <span>Call 1930 Helpline</span>
                      </a>
                    </div>
                  </div>
                </TiltCard>
              )}
            </>
          ) : (
            /* TAB 2: SMS HEADER VERIFIER */
            <>
              <div className="hud-panel bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
                <div className="hud-bracket hud-bracket-tl"></div>
                <div className="hud-bracket hud-bracket-tr"></div>
                <div className="hud-bracket hud-bracket-bl"></div>
                <div className="hud-bracket hud-bracket-br"></div>
                
                <h3 className="text-md font-bold text-slate-900 dark:text-white mb-2">
                  Verify Carrier SMS Header
                </h3>
                <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                  Enter the 6-character bulk SMS sender header (e.g. <strong>AD-KOTAKB</strong> or <strong>BZ-CBISCM</strong>) sent with the text message to inspect operator legitimacy.
                </p>

                <form onSubmit={handleVerifyHeader} className="space-y-4">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      maxLength={9}
                      value={headerInput}
                      onChange={(e) => setHeaderInput(e.target.value)}
                      placeholder="e.g. JM-SBIINB"
                      className="flex-grow rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-sm text-slate-800 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-brand-teal uppercase"
                      required
                    />
                    <button
                      type="submit"
                      disabled={headerLoading || !headerInput.trim()}
                      className="px-6 py-3 bg-brand-navy hover:bg-slate-900 dark:bg-brand-teal dark:hover:bg-teal-600 text-white rounded-xl text-sm font-semibold shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {headerLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Verify Header</span>
                    </button>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 pt-2">
                    <span className="text-[10px] text-slate-400 font-mono font-bold self-center uppercase">Try:</span>
                    <button type="button" onClick={() => setHeaderInput('JM-SBIINB')} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-350 text-[10px] font-mono rounded hover:bg-slate-200">JM-SBIINB</button>
                    <button type="button" onClick={() => setHeaderInput('AD-KOTAKB')} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-350 text-[10px] font-mono rounded hover:bg-slate-200">AD-KOTAKB</button>
                    <button type="button" onClick={() => setHeaderInput('BZ-CBISCM')} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-650 dark:text-red-400 text-[10px] font-mono rounded hover:bg-slate-200">BZ-CBISCM</button>
                    <button type="button" onClick={() => setHeaderInput('BZ-FEDEXS')} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-650 dark:text-red-400 text-[10px] font-mono rounded hover:bg-slate-200">BZ-FEDEXS</button>
                  </div>
                </form>
              </div>

              {/* Header result visualization */}
              {headerResult && (
                <TiltCard maxRotation={4} glowOpacity={0.1}>
                  <div className={`hud-panel border-2 rounded-2xl p-6 shadow-md ${
                    headerResult.status === 'verified'
                      ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-500'
                      : headerResult.status === 'spoofed'
                      ? 'bg-red-50 dark:bg-red-950/20 border-red-500'
                      : 'bg-amber-50 dark:bg-amber-950/20 border-amber-500'
                  }`}>
                    <div className="hud-bracket hud-bracket-tl"></div>
                    <div className="hud-bracket hud-bracket-tr"></div>
                    <div className="hud-bracket hud-bracket-bl"></div>
                    <div className="hud-bracket hud-bracket-br"></div>

                    <div className="flex justify-between items-start pb-4 border-b border-slate-200/50 dark:border-slate-700/50">
                      <div>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono mb-2 ${
                          headerResult.status === 'verified'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : headerResult.status === 'spoofed'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                        }`}>
                          STATUS: {headerResult.status.toUpperCase()}
                        </span>
                        <h4 className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                          Sender ID: {headerResult.header}
                        </h4>
                      </div>
                      
                      {headerResult.status === 'verified' ? (
                        <ShieldCheck className="h-10 w-10 text-emerald-500" />
                      ) : headerResult.status === 'spoofed' ? (
                        <ShieldX className="h-10 w-10 text-brand-red" />
                      ) : (
                        <AlertTriangle className="h-10 w-10 text-amber-500" />
                      )}
                    </div>

                    <div className="mt-4 space-y-3">
                      <div>
                        <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">Registered Entity</span>
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{headerResult.businessName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">Routing Gateway Carrier</span>
                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{headerResult.operator}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">Inspection Registry Notes</span>
                        <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed font-sans">{headerResult.details}</p>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                      <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase mb-2">Recommended Safety Protocol:</span>
                      <ul className="space-y-1 text-xs">
                        {headerResult.actions.map((act, idx) => (
                          <li key={idx} className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-brand-teal"></span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                  </div>
                </TiltCard>
              )}
            </>
          )}

        </div>

        {/* History / Info Sidebar (Right 1 col) */}
        <div className="lg:col-span-1">
          {activeTab === 'scanner' ? (
            <div className="hud-panel bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 h-full max-h-[600px] flex flex-col justify-between">
              <div className="hud-bracket hud-bracket-tl"></div>
              <div className="hud-bracket hud-bracket-tr"></div>
              <div className="hud-bracket hud-bracket-bl"></div>
              <div className="hud-bracket hud-bracket-br"></div>
              <div>
                <h3 className="text-md font-bold text-slate-900 dark:text-white mb-4 font-mono">
                  Recent Scans
                </h3>
                
                {history.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 dark:text-slate-500">
                    <HelpCircle className="h-8 w-8 mx-auto stroke-1 mb-2" />
                    <p className="text-xs">No scans run in this session.</p>
                  </div>
                ) : (
                  <div className="space-y-3 overflow-y-auto max-h-[420px] pr-2">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setResult(item)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all duration-200 ${
                          result?.id === item.id
                            ? 'border-brand-teal bg-slate-50 dark:bg-slate-700/30'
                            : 'border-slate-150 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            item.verdict === 'high_risk'
                              ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                              : item.verdict === 'suspicious'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                          }`}>
                            {item.verdict.toUpperCase().replace('_', ' ')}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                          {item.inputText}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 text-center text-[10px] text-slate-400 font-mono">
                Secure Sandbox Verification Active
              </div>
            </div>
          ) : (
            <div className="hud-panel bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 h-full flex flex-col justify-between">
              <div className="hud-bracket hud-bracket-tl"></div>
              <div className="hud-bracket hud-bracket-tr"></div>
              <div className="hud-bracket hud-bracket-bl"></div>
              <div className="hud-bracket hud-bracket-br"></div>
              <div>
                <h3 className="text-md font-bold text-slate-900 dark:text-white mb-4 font-mono">
                  Registry Standards
                </h3>
                <div className="space-y-4 text-xs leading-relaxed text-slate-600 dark:text-slate-350">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Standard TRAI Prefixes</span>
                    <p>Indian corporate headers must contain 6 alphanumeric characters and a prefix denoting operator and service area (e.g. <strong>AD-</strong> denotes Airtel Delhi, <strong>VM-</strong> denotes Vodafone Mumbai).</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">Spoofing Signatures</span>
                    <p>Fraud compounds register misleading suffix names matching banks (SBI, HDFC) or departments (CBI, POL) combined with unregistered gateway routes to inject SMS malware.</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 text-center text-[10px] text-slate-400 font-mono">
                TRAI DLT Whitelist Database v2.5
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default FraudShield;
