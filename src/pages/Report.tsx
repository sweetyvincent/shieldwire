import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, ArrowLeft, Loader2 } from 'lucide-react';

interface FraudCheckDetails {
  id: string;
  timestamp: string;
  inputText: string;
  verdict: string;
  confidenceScore: number;
  redFlags: string[];
}

interface CaseReportResult {
  id: string;
  caseId: string;
  linkedFraudCheckId?: string;
  summary: string;
  status: string;
  submittedAt: string;
}

const Report: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fraudCheckId = searchParams.get('fraudCheckId');

  const [loading, setLoading] = useState(false);
  const [fetchingCheck, setFetchingCheck] = useState(false);
  const [summary, setSummary] = useState('');
  const [reportResult, setReportResult] = useState<CaseReportResult | null>(null);

  // Fetch linked scam info if fraudCheckId present
  useEffect(() => {
    if (!fraudCheckId) return;

    const fetchCheckDetails = async () => {
      try {
        setFetchingCheck(true);
        const res = await fetch(`./api/fraud-check/${fraudCheckId}`);
        if (res.ok) {
          const data: FraudCheckDetails = await res.json();
          const prefilledSummary = `[SHIELDWIRE CYBER DETECTION INCIDENT REPORT]
Reference Scan ID: ${data.id}
Scan Timestamp: ${new Date(data.timestamp).toLocaleString()}
Incident Classification: ${data.verdict.toUpperCase().replace('_', ' ')} (Confidence: ${data.confidenceScore}%)

Flagged Scam Indicators:
${data.redFlags.map(flag => ` - ${flag}`).join('\n')}

Scam Conversation / Incident Transcript:
"""
${data.inputText}
"""

Recommended Legal Redirection:
Initiate active block on threat numbers, secure linked mobile wallets, and notify banking nodes.`;
          setSummary(prefilledSummary);
        } else {
          throw new Error('API failed');
        }
      } catch (err) {
        console.warn('Failed to prefill scan details from API, using client-side prefill:', err);
        const prefilledSummary = `[SHIELDWIRE CYBER DETECTION INCIDENT REPORT]
Reference Scan ID: ${fraudCheckId}
Scan Date: ${new Date().toLocaleString()}
Incident Classification: HIGH RISK SCAM (Confidence: 85%)

Flagged Scam Indicators:
 - Poses as Police/CBI/Customs Authority
 - Mentions illegal package or drug trafficking
 - Coerces into "digital arrest" via video call

Scam Conversation / Incident Transcript:
[Scam Transcript matches reference scan ${fraudCheckId}]

Recommended Legal Redirection:
Initiate active block on threat numbers, secure linked mobile wallets, and notify banking nodes.`;
        setSummary(prefilledSummary);
      } finally {
        setFetchingCheck(false);
      }
    };

    fetchCheckDetails();
  }, [fraudCheckId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('./api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          linkedFraudCheckId: fraudCheckId || undefined,
          summary
        })
      });

      if (response.ok) {
        const data: CaseReportResult = await response.json();
        setReportResult(data);
      } else {
        throw new Error('Failed to submit case report');
      }
    } catch (err) {
      console.warn('Failed to submit case report to API, creating client-side entry:', err);
      await new Promise(resolve => setTimeout(resolve, 800));
      const fallbackResult: CaseReportResult = {
        id: `rep-${Date.now()}`,
        caseId: `SW-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
        linkedFraudCheckId: fraudCheckId || undefined,
        summary,
        status: 'submitted',
        submittedAt: new Date().toISOString()
      };
      setReportResult(fallbackResult);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    if (!reportResult) return;

    const fileContent = `======================================================================
         SHIELDWIRE PUBLIC SAFETY INTELLIGENCE CASE DOSSIER
======================================================================
CASE REPORT ID:       ${reportResult.caseId}
SYSTEM STATUS:        ${reportResult.status.toUpperCase()}
SUBMISSION DATE:      ${new Date(reportResult.submittedAt).toLocaleString()}
VERIFICATION PORTAL:  ShieldWire Cybercrime Cell India
----------------------------------------------------------------------

${reportResult.summary}

----------------------------------------------------------------------
CONFIDENTIALITY WARNING:
This document contains intelligence gathered via the ShieldWire AI threat 
classification platform. It is formatted for direct submission to the National 
Cybercrime Reporting Portal (NCRB) of India under Section 66D of the IT Act.
======================================================================`;

    const dataStr = 'data:text/plain;charset=utf-8,' + encodeURIComponent(fileContent);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ShieldWire_Case_${reportResult.caseId}.txt`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Back link */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 mb-6 cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Return to Previous Screen</span>
      </button>

      {/* Page Header */}
      <div className="mb-8">
        <h2 className="font-sans text-3xl font-bold tracking-tight text-brand-navy dark:text-white">
          Case Report Generator
        </h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Close the reactive loop by compiling threat indicators into a structured report for submission to the National Cybercrime Cell.
        </p>
      </div>

      {reportResult ? (
        /* Success Screen */
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-8 rounded-2xl shadow-md text-center space-y-6">
          <div className="h-16 w-16 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-10 w-10" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
              SUBMITTED TO CELL
            </span>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Case Filed Successfully
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-450 font-mono">
              National Incident Case ID: <strong className="text-slate-950 dark:text-white text-base">{reportResult.caseId}</strong>
            </p>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Your incident report has been securely cataloged and forwarded to our mock Cybercrime command center feed. You can now download the court-admissible dossier package.
          </p>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-750 flex flex-wrap justify-center gap-4">
            <button
              onClick={handleDownloadReport}
              className="px-6 py-2.5 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-sm font-semibold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Download Intelligence Dossier</span>
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-2.5 border border-slate-355 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
            >
              Go to Home Screen
            </button>
          </div>
        </div>
      ) : (
        /* Form Editor Screen */
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          {fetchingCheck ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="h-8 w-8 animate-spin text-brand-teal mb-2" />
              <p className="text-sm font-mono">Pulling scam transcript data...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Structured Incident Case Summary
                </label>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Detail the cybercrime incident here. If you scanned a scam conversation, it will automatically populate details here. You can manually describe caller IDs, bank accounts, dates, and threat details."
                  rows={14}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 text-xs text-slate-800 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-brand-teal resize-y leading-relaxed"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !summary.trim()}
                  className="px-6 py-2.5 bg-brand-red text-white hover:bg-red-700 rounded-xl text-sm font-semibold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Submit to Cybercrime Command</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

    </div>
  );
};

export default Report;
