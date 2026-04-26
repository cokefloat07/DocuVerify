import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle, AlertTriangle, XCircle, ChevronLeft, FileText } from 'lucide-react';

const API_BASE_URL = '/api';

const FIELD_LABELS = { name: 'Name', dob: 'Date of Birth', address: 'Address', city: 'City' };

export default function ResultsView() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/results/${sessionId}`);
        setResults(response.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [sessionId]);

  if (loading) {
    return <div className="text-center mt-20 text-slate-500 font-medium">Loading results...</div>;
  }

  if (!results) {
    return <div className="text-center mt-20 text-red-500 font-medium">Failed to load results.</div>;
  }

  const { overall_score, eligible, message, documents, comparisons } = results;
  const percentage = Math.round((overall_score || 0) * 100);

  // Deduplicate comparisons: keep only one entry per unique doc pair
  const seenPairs = new Set();
  const uniqueComparisons = (comparisons || []).filter(comp => {
    const key = [comp.doc1_id, comp.doc2_id].sort().join('|');
    if (seenPairs.has(key)) return false;
    seenPairs.add(key);
    return true;
  });

  // Build a map of doc id -> filename for comparison headers
  const docMap = Object.fromEntries((documents || []).map(d => [d.id, d.filename]));

  let StatusIcon = AlertTriangle;
  let statusColor = 'text-yellow-500';
  let bgStatus = 'bg-yellow-50 border-yellow-200';

  if (eligible === true) {
    StatusIcon = CheckCircle;
    statusColor = 'text-emerald-500';
    bgStatus = 'bg-emerald-50 border-emerald-200';
  } else if (overall_score < 0.70) {
    StatusIcon = XCircle;
    statusColor = 'text-red-500';
    bgStatus = 'bg-red-50 border-red-200';
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <button
        onClick={() => navigate('/')}
        className="flex items-center text-slate-500 hover:text-slate-800 transition-colors font-medium bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-200 w-max"
      >
        <ChevronLeft className="w-5 h-5 mr-1" />
        Start New Verification
      </button>

      {/* Overall result banner */}
      <div className={`rounded-3xl border p-8 shadow-sm ${bgStatus}`}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center">
            <StatusIcon className={`w-16 h-16 mr-6 flex-shrink-0 ${statusColor}`} />
            <div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">{message}</h2>
              <p className="text-slate-600 font-medium text-lg">
                Overall Consistency Score:{' '}
                <span className={`font-bold ${statusColor}`}>{percentage}%</span>
              </p>
            </div>
          </div>

          {/* Circular score gauge */}
          <div className="w-32 h-32 relative flex-shrink-0">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <path className="stroke-black/5" strokeWidth="3" fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <path
                className={`${statusColor} stroke-current`}
                strokeDasharray={`${percentage}, 100`}
                strokeWidth="3" strokeLinecap="round" fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-2xl font-bold ${statusColor}`}>{percentage}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Extracted data per document */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {documents.map((doc, idx) => (
          <div key={doc.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center overflow-hidden">
                <FileText className="w-5 h-5 text-indigo-400 mr-2 flex-shrink-0" />
                <h3 className="text-base font-bold text-slate-800 truncate">{doc.filename}</h3>
              </div>
              <span className="ml-2 px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full uppercase tracking-wider flex-shrink-0">
                Doc {idx + 1}
              </span>
            </div>

            <div className="space-y-4">
              {['name', 'dob', 'address', 'city'].map(field => (
                <div key={field} className="flex flex-col">
                  <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">
                    {FIELD_LABELS[field]}
                  </span>
                  <span className="text-slate-800 font-medium break-words">
                    {doc.extracted_data?.[field] || (
                      <span className="text-slate-300 italic font-normal">Not found</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Cross-verification table */}
      {uniqueComparisons.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-xl font-bold text-slate-800">Cross-Verification Details</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {uniqueComparisons.map((comp, idx) => {
              const doc1Name = docMap[comp.doc1_id] || comp.doc1_id;
              const doc2Name = docMap[comp.doc2_id] || comp.doc2_id;
              const pairScore = Math.round(comp.average_score * 100);
              return (
                <div key={idx} className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-semibold text-slate-500">
                      <span className="text-slate-700">{doc1Name}</span>
                      <span className="mx-2 text-slate-400">vs</span>
                      <span className="text-slate-700">{doc2Name}</span>
                    </p>
                    <span className={`text-sm font-bold px-3 py-1 rounded-full ${pairScore >= 90 ? 'bg-emerald-100 text-emerald-700' : pairScore >= 70 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                      Pair Score: {pairScore}%
                    </span>
                  </div>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-slate-400 font-semibold text-xs uppercase tracking-wider border-b border-slate-100">
                        <th className="pb-2 px-2">Field</th>
                        <th className="pb-2 px-2">Similarity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {Object.entries(comp.field_scores).map(([field, score]) => {
                        const pct = Math.round(score * 100);
                        const color = pct >= 85 ? 'bg-emerald-500' : pct >= 60 ? 'bg-yellow-500' : 'bg-red-500';
                        const textColor = pct >= 85 ? 'text-emerald-600' : pct >= 60 ? 'text-yellow-600' : 'text-red-600';
                        return (
                          <tr key={field}>
                            <td className="py-3 px-2 font-medium text-slate-700 w-1/4 capitalize">
                              {FIELD_LABELS[field] || field}
                            </td>
                            <td className="py-3 px-2 w-3/4">
                              <div className="flex items-center gap-3">
                                <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                                  <div className={`h-2 rounded-full ${color}`} style={{ width: `${pct}%` }} />
                                </div>
                                <span className={`text-sm font-bold w-10 text-right ${textColor}`}>{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
