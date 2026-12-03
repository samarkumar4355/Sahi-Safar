import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Car, Bike, Clock, IndianRupee, ShieldCheck } from 'lucide-react';
import { ProvenanceBadge } from './ProvenanceBadge';

interface CabsDeskCardProps {
  originName: string;
  destinationName: string;
  distanceKm: number;
  deeplinks?: {
    uber: string;
    ola: string;
    rapido: string;
  };
}

export const CabsDeskCard: React.FC<CabsDeskCardProps> = ({
  originName,
  destinationName,
  distanceKm,
  deeplinks,
}) => {
  const dist = Math.max(1.0, distanceKm);

  // Road estimates
  const cabMins = Math.max(10, Math.round((dist / 22) * 60));
  const bikeMins = Math.max(7, Math.round((dist / 28) * 60));

  const uberFare = Math.round(45 + dist * 14.5);
  const olaFare = Math.round(40 + dist * 14.0);
  const rapidoFare = Math.round(20 + dist * 6.5);

  return (
    <div className="bg-white rounded-3xl p-5 mb-5 border-2 border-sunshine/40 shadow-joyful">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-full bg-sunshine text-navy">
            <Car className="w-4 h-4" />
          </span>
          <div>
            <h4 className="font-display font-bold text-base text-navy">
              Cabs & Bike Rides Desk (Ola • Uber • Rapido)
            </h4>
            <p className="text-[11px] text-navy/70">
              Direct ride apps with prefilled pickup: <strong>{originName}</strong> → <strong>{destinationName}</strong>
            </p>
          </div>
        </div>
        <ProvenanceBadge type="Estimate" note="Official deep links. Dynamic prices confirmed in respective app." />
      </div>

      {/* 3 Ride Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-3">
        {/* Uber */}
        <div className="bg-cream/40 rounded-2xl p-3.5 border border-sunshine/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-extrabold text-sm text-navy">Uber (Go / Auto)</span>
              <span className="bg-black text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Uber</span>
            </div>
            <div className="space-y-1 text-xs text-navy/80 mb-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] text-navy/60">
                  <Clock className="w-3 h-3 text-coral" /> Time
                </span>
                <span className="font-bold text-navy">~{cabMins} mins</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] text-navy/60">
                  <IndianRupee className="w-3 h-3 text-mint" /> Est. Fare
                </span>
                <span className="font-bold text-navy">₹{uberFare - 15} – ₹{uberFare + 20}</span>
              </div>
            </div>
          </div>
          <a
            href={deeplinks?.uber || 'https://m.uber.com'}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-black text-white text-xs font-bold hover:bg-black/80 flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-xs"
          >
            <span>Book on Uber</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Ola */}
        <div className="bg-cream/40 rounded-2xl p-3.5 border border-sunshine/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-extrabold text-sm text-navy">Ola (Mini / Prime)</span>
              <span className="bg-lime-500 text-navy text-[10px] font-bold px-2 py-0.5 rounded-full">Ola</span>
            </div>
            <div className="space-y-1 text-xs text-navy/80 mb-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] text-navy/60">
                  <Clock className="w-3 h-3 text-coral" /> Time
                </span>
                <span className="font-bold text-navy">~{cabMins} mins</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] text-navy/60">
                  <IndianRupee className="w-3 h-3 text-mint" /> Est. Fare
                </span>
                <span className="font-bold text-navy">₹{olaFare - 15} – ₹{olaFare + 20}</span>
              </div>
            </div>
          </div>
          <a
            href={deeplinks?.ola || 'https://book.olacabs.com'}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-lime-500 text-navy text-xs font-bold hover:bg-lime-600 flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-xs"
          >
            <span>Book on Ola</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Rapido */}
        <div className="bg-cream/40 rounded-2xl p-3.5 border border-sunshine/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-extrabold text-sm text-navy flex items-center gap-1">
                <Bike className="w-3.5 h-3.5 text-navy" /> Rapido (Bike / Auto)
              </span>
              <span className="bg-yellow-400 text-navy text-[10px] font-bold px-2 py-0.5 rounded-full">Rapido</span>
            </div>
            <div className="space-y-1 text-xs text-navy/80 mb-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] text-navy/60">
                  <Clock className="w-3 h-3 text-coral" /> Time (Fastest)
                </span>
                <span className="font-bold text-mint">~{bikeMins} mins</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] text-navy/60">
                  <IndianRupee className="w-3 h-3 text-mint" /> Est. Fare
                </span>
                <span className="font-bold text-navy">₹{rapidoFare - 10} – ₹{rapidoFare + 15}</span>
              </div>
            </div>
          </div>
          <a
            href={deeplinks?.rapido || 'https://rapido.bike'}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-yellow-400 text-navy text-xs font-bold hover:bg-yellow-500 flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-xs"
          >
            <span>Book on Rapido</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <p className="text-[11px] text-navy/60 text-center">
        💡 Tapping any button opens the official app directly with pickup and drop-off prefilled.
      </p>
    </div>
  );
};
