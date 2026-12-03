import React from 'react';
import { motion } from 'framer-motion';
import { Train, Car, Zap, Shield, Sparkles } from 'lucide-react';

export type DeskCategory = 'all' | 'public_transit' | 'cabs_and_bikes' | 'road_mobility' | 'women_safety';

interface DeskTabsProps {
  activeDesk: DeskCategory;
  onSelectDesk: (desk: DeskCategory) => void;
  counts: {
    all: number;
    public_transit: number;
    cabs_and_bikes: number;
    road_mobility: number;
    hasWomenPick: boolean;
  };
}

export const DeskTabs: React.FC<DeskTabsProps> = ({
  activeDesk,
  onSelectDesk,
  counts,
}) => {
  const tabs = [
    { id: 'all', label: 'All Options', icon: Sparkles, count: counts.all },
    { id: 'public_transit', label: 'Metro & Bus', icon: Train, count: counts.public_transit },
    { id: 'cabs_and_bikes', label: 'Ola / Uber / Rapido', icon: Car, count: counts.cabs_and_bikes },
    { id: 'road_mobility', label: 'Auto & E-Rickshaw', icon: Zap, count: counts.road_mobility },
    ...(counts.hasWomenPick
      ? [{ id: 'women_safety', label: "Women's Safety Pick", icon: Shield, count: 1, highlight: true }]
      : []),
  ];

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto py-2 px-1 my-3 scrollbar-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeDesk === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onSelectDesk(tab.id as DeskCategory)}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all border ${
              isActive
                ? tab.highlight
                  ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                  : 'bg-navy text-white border-navy shadow-sm'
                : tab.highlight
                ? 'bg-purple-50 text-purple-800 border-purple-300 hover:bg-purple-100'
                : 'bg-white text-navy/75 border-sunshine/50 hover:bg-sunshine/20'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : tab.highlight ? 'text-purple-600' : 'text-sunshine'}`} />
            <span>{tab.label}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-navy/60'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
