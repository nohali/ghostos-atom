import React, { useState, useEffect } from 'react';
import { Cloud, Sun, CloudRain, Wind, Droplets, MapPin } from 'lucide-react';

export const WeatherApp: React.FC = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-b from-[#4A90E2] to-[#50E3C2] text-white">
        <div className="animate-pulse flex flex-col items-center">
          <Sun size={48} className="mb-4 opacity-50" />
          <div className="text-sm font-medium opacity-70">Chargement de la météo...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#4A90E2] to-[#50E3C2] text-white overflow-hidden select-none">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="flex items-center gap-2 mb-2 opacity-80">
          <MapPin size={16} />
          <span className="text-sm font-medium tracking-wide">Paris, France</span>
        </div>
        <div className="text-7xl font-light tracking-tighter mb-4">18°</div>
        <div className="flex items-center gap-3 text-xl font-medium mb-8">
          <Sun size={28} className="text-yellow-300" />
          <span>Ensoleillé</span>
        </div>
        
        <div className="flex gap-8 w-full max-w-xs justify-center bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20">
          <div className="flex flex-col items-center gap-1">
            <Wind size={20} className="opacity-70" />
            <span className="text-sm font-bold">12 km/h</span>
            <span className="text-[10px] opacity-60 uppercase tracking-wider">Vent</span>
          </div>
          <div className="w-[1px] bg-white/20" />
          <div className="flex flex-col items-center gap-1">
            <Droplets size={20} className="opacity-70" />
            <span className="text-sm font-bold">45%</span>
            <span className="text-[10px] opacity-60 uppercase tracking-wider">Humidité</span>
          </div>
        </div>
      </div>
      
      <div className="h-32 bg-black/10 backdrop-blur-md border-t border-white/10 p-4 flex gap-4 overflow-x-auto no-scrollbar">
        {[
          { time: 'Maintenant', temp: 18, icon: <Sun size={24} className="text-yellow-300" /> },
          { time: '14:00', temp: 19, icon: <Sun size={24} className="text-yellow-300" /> },
          { time: '15:00', temp: 20, icon: <Cloud size={24} className="text-white" /> },
          { time: '16:00', temp: 19, icon: <CloudRain size={24} className="text-blue-200" /> },
          { time: '17:00', temp: 17, icon: <CloudRain size={24} className="text-blue-200" /> },
          { time: '18:00', temp: 15, icon: <Cloud size={24} className="text-white" /> },
        ].map((item, i) => (
          <div key={i} className="flex flex-col items-center justify-between min-w-[60px]">
            <span className="text-xs font-medium opacity-80">{item.time}</span>
            {item.icon}
            <span className="text-lg font-bold">{item.temp}°</span>
          </div>
        ))}
      </div>
    </div>
  );
};
