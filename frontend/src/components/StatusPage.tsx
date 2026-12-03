import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Activity, Server, Cpu, Database, CheckCircle2 } from 'lucide-react';
import { fetchSystemHealth } from '../services/api';

interface StatusPageProps {
  onClose: () => void;
}

export const StatusPage: React.FC<StatusPageProps> = ({ onClose }) => {
  const [healthData, setHealthData] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSystemHealth()
      .then((data) => setHealthData(data))
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bg-cream rounded-4xl p-6 shadow-2xl border-4 border-sunshine relative flex flex-col max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-sunshine/40 mb-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-full bg-skyblue/20 text-skyblue">
              <Activity className="w-5 h-5 text-skyblue" />
            </span>
            <div>
              <h3 className="font-display font-extrabold text-lg text-navy">System & Model Status</h3>
              <p className="text-xs text-navy/70">Live runtime verification for DigitalOcean deployment</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close status"
            className="p-2 rounded-full bg-white hover:bg-coral/20 text-navy transition-all border border-sunshine/40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-navy">Loading system health metrics...</div>
        ) : healthData ? (
          <div className="space-y-3 text-xs text-navy">
            {/* Service Status */}
            <div className="bg-white p-4 rounded-3xl border border-mint/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Server className="w-5 h-5 text-mint" />
                <div>
                  <span className="font-bold text-sm block">API Server Online</span>
                  <span className="text-navy/60">FastAPI backend with Server-Sent Events</span>
                </div>
              </div>
              <span className="bg-mint/20 text-mint font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Healthy
              </span>
            </div>

            {/* Gemma 4 Models */}
            <div className="bg-white p-4 rounded-3xl border border-lilac/40 space-y-2">
              <div className="flex items-center gap-2 text-lilac font-bold">
                <Cpu className="w-4 h-4" />
                <span>Gemma 4 Integration Architecture</span>
              </div>
              <div className="flex justify-between pb-1 border-b border-gray-100">
                <span className="text-navy/60">Provider:</span>
                <span className="font-bold">{healthData.llm_provider || 'Google AI Studio'}</span>
              </div>
              <div className="flex justify-between pb-1 border-b border-gray-100">
                <span className="text-navy/60">Primary Model:</span>
                <span className="font-mono font-bold text-coral">{healthData.gemma_primary_model}</span>
              </div>
              <div className="flex justify-between pb-1 border-b border-gray-100">
                <span className="text-navy/60">Fallback Model (429/5xx):</span>
                <span className="font-mono font-bold text-mint">{healthData.gemma_fallback_model}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-navy/60">API Key Configured:</span>
                <span className="font-bold text-mint">
                  {healthData.api_key_configured ? 'Yes (Server-side backend/.env)' : 'Local Simulation / Demo Mode'}
                </span>
              </div>
            </div>

            {/* Data Provenance & Freshness */}
            <div className="bg-white p-4 rounded-3xl border border-sunshine/40 space-y-2">
              <div className="flex items-center gap-2 text-navy font-bold">
                <Database className="w-4 h-4 text-sunshine" />
                <span>GTFS Transit Engine & City Layers</span>
              </div>
              <div className="flex justify-between pb-1 border-b border-gray-100">
                <span className="text-navy/60">Data Freshness:</span>
                <span className="font-bold">{healthData.transit_data_freshness}</span>
              </div>
              <div className="text-[11px] text-navy/70 space-y-1 pt-1">
                {healthData.provenance_meta &&
                  Object.entries(healthData.provenance_meta).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="capitalize">{k.replace('_', ' ')}:</span>
                      <span className="font-semibold text-right max-w-[60%]">{String(v)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-coral/10 text-coral rounded-2xl text-xs">Could not fetch status data.</div>
        )}
      </motion.div>
    </div>
  );
};
