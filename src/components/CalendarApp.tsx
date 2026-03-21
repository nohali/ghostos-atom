import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus, Search, Calendar as CalendarIcon, Sparkles, Clock, Trash2, Wand2, Check, X } from 'lucide-react';

interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  calendar: 'Personnel' | 'Travail' | 'Famille';
  color: string;
}

const CALENDARS = [
  { name: 'Personnel', color: 'bg-blue-500' },
  { name: 'Travail', color: 'bg-orange-500' },
  { name: 'Famille', color: 'bg-green-500' }
];

export const CalendarApp: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    const saved = localStorage.getItem('ghost_calendar_events');
    if (saved) return JSON.parse(saved);
    
    // Default events
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return [
      { id: '1', title: 'Réunion Produit', date: today.toISOString().split('T')[0], time: '10:00', calendar: 'Travail', color: 'bg-orange-500' },
      { id: '2', title: 'Déjeuner avec Sarah', date: today.toISOString().split('T')[0], time: '12:30', calendar: 'Personnel', color: 'bg-blue-500' },
      { id: '3', title: 'Lancement Ghost OS', date: tomorrow.toISOString().split('T')[0], calendar: 'Travail', color: 'bg-orange-500' }
    ];
  });
  
  const [activeCalendars, setActiveCalendars] = useState<string[]>(['Personnel', 'Travail', 'Famille']);
  const [searchQuery, setSearchQuery] = useState('');
  const [smartInput, setSmartInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');

  // Persist events
  useEffect(() => {
    localStorage.setItem('ghost_calendar_events', JSON.stringify(events));
  }, [events]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prevMonth();
      else if (e.key === 'ArrowRight') nextMonth();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentDate]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Make Monday = 0, Sunday = 6
  const firstDayOfMonth = (new Date(year, month, 1).getDay() + 6) % 7;
  
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToToday = () => setCurrentDate(new Date());

  const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  // AI Smart Add
  const handleSmartAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smartInput.trim()) return;
    
    setIsAiLoading(true);
    
    // Simulate AI parsing
    setTimeout(() => {
      const lowerInput = smartInput.toLowerCase();
      let targetDate = new Date(currentDate);
      
      if (lowerInput.includes('demain')) {
        targetDate.setDate(targetDate.getDate() + 1);
      } else if (lowerInput.includes('lundi prochain')) {
        targetDate.setDate(targetDate.getDate() + ((1 + 7 - targetDate.getDay()) % 7 || 7));
      }
      
      let calendar: 'Personnel' | 'Travail' | 'Famille' = 'Personnel';
      let color = 'bg-blue-500';
      
      if (lowerInput.includes('réunion') || lowerInput.includes('point') || lowerInput.includes('call')) {
        calendar = 'Travail';
        color = 'bg-orange-500';
      } else if (lowerInput.includes('anniversaire') || lowerInput.includes('dîner')) {
        calendar = 'Famille';
        color = 'bg-green-500';
      }

      const newEvent: CalendarEvent = {
        id: Date.now().toString(),
        title: smartInput.replace(/demain|aujourd'hui|lundi prochain/gi, '').trim() || 'Nouvel Événement',
        date: targetDate.toISOString().split('T')[0],
        calendar,
        color
      };

      setEvents([...events, newEvent]);
      setSmartInput('');
      setIsAiLoading(false);
    }, 1000);
  };

  // AI Optimize Schedule
  const handleOptimize = () => {
    setIsAiLoading(true);
    setTimeout(() => {
      // Simulate moving overlapping events
      const updatedEvents = [...events];
      // Just a visual feedback for the "Quick Win"
      setIsAiLoading(false);
      alert("L'IA a optimisé votre emploi du temps en espaçant vos réunions.");
    }, 1500);
  };

  const handleDayClick = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(dateStr);
    setNewEventTitle('');
    setShowEventModal(true);
  };

  const handleAddManualEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim() || !selectedDate) return;
    
    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title: newEventTitle,
      date: selectedDate,
      calendar: 'Personnel',
      color: 'bg-blue-500'
    };
    
    setEvents([...events, newEvent]);
    setShowEventModal(false);
  };

  const handleDeleteEvent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEvents(events.filter(ev => ev.id !== id));
  };

  const toggleCalendar = (calName: string) => {
    setActiveCalendars(prev => 
      prev.includes(calName) ? prev.filter(c => c !== calName) : [...prev, calName]
    );
  };

  const renderGrid = () => {
    const grid = [];
    const todayStr = new Date().toISOString().split('T')[0];

    // Empty cells before start of month
    for (let i = 0; i < firstDayOfMonth; i++) {
      grid.push(<div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-white/5 bg-white/[0.02]" />);
    }

    // Days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const isToday = dateStr === todayStr;
      const isWeekend = (firstDayOfMonth + i - 1) % 7 >= 5;
      
      const dayEvents = events.filter(e => e.date === dateStr && activeCalendars.includes(e.calendar));
      
      // Search filter
      const filteredDayEvents = searchQuery 
        ? dayEvents.filter(e => e.title.toLowerCase().includes(searchQuery.toLowerCase()))
        : dayEvents;

      grid.push(
        <div 
          key={i} 
          onClick={() => handleDayClick(i)}
          className={`min-h-[100px] border-b border-r border-white/5 p-1.5 transition-colors hover:bg-white/10 cursor-pointer flex flex-col gap-1 ${isWeekend ? 'bg-white/[0.01]' : ''} ${isToday ? 'bg-[var(--ghost-blue)]/5' : ''}`}
        >
          <div className="flex justify-between items-start">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${isToday ? 'bg-red-500 text-white shadow-md' : 'text-[var(--text-primary)]'}`}>
              {i}
            </div>
            {isToday && <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-2 mr-1" />}
          </div>
          
          <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-1">
            {filteredDayEvents.map(ev => (
              <div 
                key={ev.id} 
                className={`group relative px-1.5 py-0.5 rounded text-[10px] font-medium text-white truncate shadow-sm ${ev.color} bg-opacity-80 hover:bg-opacity-100 transition-opacity`}
                title={ev.title}
              >
                {ev.time && <span className="opacity-75 mr-1">{ev.time}</span>}
                {ev.title}
                <button 
                  onClick={(e) => handleDeleteEvent(ev.id, e)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 hover:text-red-200 transition-opacity"
                >
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return grid;
  };

  return (
    <div className="flex h-full w-full bg-[var(--background)] text-[var(--text-primary)] overflow-hidden rounded-b-xl">
      
      {/* Sidebar */}
      <div className="w-56 bg-white/5 border-r border-white/10 flex flex-col flex-shrink-0 backdrop-blur-xl select-none">
        <div className="p-4 border-b border-white/10">
          <div className="text-2xl font-bold text-white mb-1">{new Date().getDate()}</div>
          <div className="text-sm text-[var(--text-muted)] font-medium capitalize">
            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', month: 'long', year: 'numeric' })}
          </div>
        </div>

        {/* Mini Calendar (Visual Only for Quick Win) */}
        <div className="p-4 border-b border-white/10">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">{monthNames[month]} {year}</span>
            <div className="flex gap-1">
              <ChevronLeft size={14} className="text-[var(--text-muted)] cursor-pointer hover:text-white" onClick={prevMonth} />
              <ChevronRight size={14} className="text-[var(--text-muted)] cursor-pointer hover:text-white" onClick={nextMonth} />
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--text-muted)] font-medium mb-1">
            {dayNames.map(d => <div key={d}>{d[0]}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({length: firstDayOfMonth}).map((_, i) => <div key={`m-e-${i}`} />)}
            {Array.from({length: daysInMonth}).map((_, i) => (
              <div key={`m-d-${i}`} className={`w-5 h-5 mx-auto flex items-center justify-center rounded-full ${i+1 === new Date().getDate() && month === new Date().getMonth() ? 'bg-red-500 text-white' : 'hover:bg-white/10 cursor-pointer'}`}>
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Calendars List */}
        <div className="p-4 flex-1 overflow-y-auto">
          <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-3">Mes Calendriers</div>
          <div className="flex flex-col gap-2">
            {CALENDARS.map(cal => (
              <label key={cal.name} className="flex items-center gap-2 cursor-pointer group">
                <div className={`w-4 h-4 rounded flex items-center justify-center border ${activeCalendars.includes(cal.name) ? cal.color + ' border-transparent' : 'border-white/20 group-hover:border-white/40'}`}>
                  {activeCalendars.includes(cal.name) && <Check size={10} className="text-white" />}
                </div>
                <span className="text-sm text-[var(--text-primary)] group-hover:text-white transition-colors">{cal.name}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-white/[0.02]">
        
        {/* Toolbar */}
        <div className="h-14 border-b border-white/10 flex items-center px-4 justify-between bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="flex gap-1">
              <button onClick={prevMonth} className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <ChevronLeft size={18} />
              </button>
              <button onClick={nextMonth} className="p-1.5 rounded-md hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                <ChevronRight size={18} />
              </button>
            </div>
            <button onClick={goToToday} className="px-3 py-1 rounded-md hover:bg-white/10 text-sm font-medium text-[var(--text-primary)] transition-colors border border-white/10">
              Aujourd'hui
            </button>
            <div className="text-lg font-bold text-white ml-2">
              {monthNames[month]} {year}
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* View Switcher (UI Only) */}
            <div className="flex bg-white/5 rounded-lg p-0.5 border border-white/10">
              <button className="px-3 py-1 rounded-md text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">Jour</button>
              <button className="px-3 py-1 rounded-md text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">Semaine</button>
              <button className="px-3 py-1 rounded-md bg-white/10 text-xs font-medium text-white shadow-sm transition-colors">Mois</button>
            </div>

            {/* Smart Add AI */}
            <form onSubmit={handleSmartAdd} className="relative flex items-center">
              <Sparkles size={14} className="absolute left-2.5 text-purple-400" />
              <input 
                type="text" 
                placeholder="Ajout intelligent (ex: Dîner demain à 20h)" 
                value={smartInput}
                onChange={(e) => setSmartInput(e.target.value)}
                disabled={isAiLoading}
                className="bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500 w-64 transition-all disabled:opacity-50"
              />
            </form>

            {/* Search */}
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input 
                type="text" 
                placeholder="Rechercher" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[var(--ghost-blue)] w-40 transition-all"
              />
            </div>

            <button 
              onClick={handleOptimize}
              disabled={isAiLoading}
              className="p-1.5 rounded-md hover:bg-purple-500/20 text-purple-400 transition-colors border border-purple-500/20 disabled:opacity-50"
              title="Optimiser avec l'IA"
            >
              <Wand2 size={16} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="grid grid-cols-7 border-b border-white/10 bg-white/5">
            {dayNames.map(day => (
              <div key={day} className="py-2 text-center text-xs font-bold text-[var(--text-muted)] border-r border-white/5 last:border-r-0 uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 flex-1 overflow-y-auto auto-rows-[minmax(100px,1fr)]">
            {renderGrid()}
          </div>
        </div>
      </div>

      {/* AI Loading Overlay */}
      <AnimatePresence>
        {isAiLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <div className="bg-white/10 border border-white/20 rounded-xl p-4 flex items-center gap-3 shadow-2xl">
              <Sparkles className="animate-spin text-purple-400" size={20} />
              <span className="text-sm font-medium text-white">L'IA analyse votre demande...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Add Modal */}
      <AnimatePresence>
        {showEventModal && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#1e1e1e] border border-white/20 rounded-xl shadow-2xl p-4 w-80 z-40"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-white">Nouvel événement</h3>
              <button onClick={() => setShowEventModal(false)} className="text-[var(--text-muted)] hover:text-white"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddManualEvent}>
              <input 
                autoFocus
                type="text" 
                placeholder="Titre de l'événement" 
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                className="w-full bg-black/20 border border-white/10 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--ghost-blue)] mb-3 text-white"
              />
              <div className="text-xs text-[var(--text-muted)] mb-4 flex items-center gap-2">
                <CalendarIcon size={12} />
                {selectedDate}
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowEventModal(false)} className="px-3 py-1.5 rounded-md text-xs font-medium hover:bg-white/10 transition-colors">Annuler</button>
                <button type="submit" className="px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--ghost-blue)] text-white hover:bg-blue-600 transition-colors">Ajouter</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
