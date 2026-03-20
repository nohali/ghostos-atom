import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Wifi } from 'lucide-react';
import { MenuBar } from './components/MenuBar';
import { Dock } from './components/Dock';
import { Desktop } from './components/Desktop';
import { Spotlight } from './components/Spotlight';
import { GhostAtomRegistry } from './core/GhostAtomRegistry';
import { GhostAtomImpl } from './core/GhostAtomImpl';
import { SignalBus } from './core/SignalBus';
import { NaturalSelectionEngine } from './core/NaturalSelectionEngine';
import { BootDAG } from './core/BootDAG';
import { AIGateway } from './core/AIGateway';
import { Pipeline } from './core/Pipeline';
import { WindowManager } from './core/WindowManager';
import { AuthGateway } from './core/AuthGateway';
import { StorageAtom } from './core/StorageAtom';
import { TenantAtom } from './core/TenantAtom';
import { NotesAtom } from './core/NotesAtom';
import { TerminalAtom } from './core/TerminalAtom';
import { FinderAtom } from './core/FinderAtom';
import { SearchService } from './core/SearchService';
import { SyncService } from './core/SyncService';
import { VisualGeneSync } from './components/VisualGeneSync';
import { AccessControl } from './core/AccessControl';
import { VoiceIOAtom } from './core/VoiceIOAtom';
import { Kernel } from './core/Kernel';
import { Login } from './components/Login';

import { ErrorBoundary } from './components/ErrorBoundary';

import { CommandPalette } from './components/CommandPalette';
import { Wallpaper } from './components/Wallpaper';
import { Toast } from './components/Toast';
import { LockScreen } from './components/LockScreen';
import { IPhoneMirroring } from './components/iPhoneMirroring';

import { IVE_SPRINGS, Z_INDEX } from './config/designTokens';

export default function App() {
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isLocked, setIsLocked] = useState(true);
  const [isPhoneMirroringOpen, setIsPhoneMirroringOpen] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initialize core systems
    const registry = GhostAtomRegistry.getInstance();
    const signalBus = SignalBus.getInstance();
    const evolution = NaturalSelectionEngine.getInstance();
    const bootDag = BootDAG.getInstance();
    const aiGateway = AIGateway.getInstance();
    const pipeline = Pipeline.getInstance();
    const windowManager = WindowManager.getInstance();
    const authGateway = AuthGateway.getInstance();
    const storage = StorageAtom.getInstance();
    const tenantService = TenantAtom.getInstance();
    const voiceIO = VoiceIOAtom.getInstance();
    const notes = new NotesAtom();
    const terminal = TerminalAtom.getInstance();
    const finder = FinderAtom.getInstance();
    const searchService = SearchService.getInstance();
    
    // Register core systems as atoms
    registry.register(signalBus);
    registry.register(bootDag);
    registry.register(aiGateway);
    registry.register(pipeline);
    registry.register(windowManager);
    registry.register(authGateway);
    registry.register(storage);
    registry.register(tenantService);
    registry.register(voiceIO);
    registry.register(notes);
    registry.register(terminal);
    registry.register(finder);
    registry.register(searchService);

    // Load from storage
    const snapshots = storage.load();
    if (snapshots.length > 0) {
      registry.loadSnapshot(snapshots);
    }
    storage.startAutoSave();

    // Listen to auth changes
    const unsubscribeAuth = authGateway.onChange(() => {
      setIsAuthenticated(authGateway.isAuth());
    });

    // Initial session check
    authGateway.checkSession().then(isAuth => {
      setIsAuthenticated(isAuth);
    });
    
    if (registry.getAll().length <= 6) {
      const kernel = new GhostAtomImpl({
        id: 'kernel:core',
        label: 'Kernel Core',
        category: 'orchestrator',
        traits: ['boot-critical', 'kernel'],
        edges: [],
        level: 'L2',
        layer: 'kernel',
        profile: 'full'
      });
      registry.register(kernel);

      // Create some dummy atoms for the stats
      for (let i = 0; i < 10; i++) {
        const atom = new GhostAtomImpl({
          id: `atom:${i}`,
          label: `Atom ${i}`,
          category: 'reflex',
          traits: ['ephemeral'],
          edges: [],
          level: 'L1',
          layer: 'reflex',
          profile: 'standard'
        });
        atom.setFitness(0.4 + Math.random() * 0.6);
        registry.register(atom);
      }
    }

    const syncService = SyncService.getInstance();
    const accessControl = AccessControl.getInstance();
    registry.register(syncService);
    registry.register(accessControl);
    
    // Listen for iPhone Mirroring toggle
    const unsubPhone = signalBus.subscribe('iphone:toggle', () => {
      setIsPhoneMirroringOpen(prev => !prev);
    });

    // Listen for lock screen
    const unsubLock = signalBus.subscribe('screen:lock', () => {
      setIsLocked(true);
    });

    // Start systems
    Kernel.boot();
    evolution.start();
    bootDag.boot();
    syncService.start();

    // Global Shortcuts
    // ⌘K : Spotlight Search
    // ⌘⇧P : Command Palette
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSpotlightOpen(prev => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
      // ⌃⌘Q : Lock Screen
      if ((e.metaKey || e.ctrlKey) && e.key === 'q' && !e.shiftKey) {
        e.preventDefault();
        setIsLocked(true);
      }
      // ⌘⇧M : iPhone Mirroring
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'M') {
        e.preventDefault();
        setIsPhoneMirroringOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      evolution.stop();
      unsubPhone();
      unsubLock();
    };
  }, []);

  return (
    <ErrorBoundary>
      <VisualGeneSync />
      <div className="w-screen h-screen overflow-hidden bg-[var(--background)] relative selection:bg-[var(--ghost-blue)]/30 selection:text-[var(--text-primary)]">
        {/* Pixel Quality Noise Overlay */}
        <div className="noise-overlay" />
        
        {!isAuthenticated && <Login />}
        
        <AnimatePresence>
          {!isOnline && (
            <motion.div
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -40, opacity: 0 }}
              className="absolute top-12 left-1/2 -translate-x-1/2 px-4 py-2 glass-ultraThick bg-[var(--alert-coral)]/80 text-white text-xs font-bold rounded-full shadow-lg flex items-center gap-2 border border-white/20"
              style={{ zIndex: Z_INDEX.overlay }}
            >
              <Wifi size={14} className="opacity-70" />
              <span>Mode Hors-Ligne : Les modifications seront synchronisées plus tard.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Wallpaper */}
        <Wallpaper isOnline={isOnline} />

        <div className="relative z-10 w-full h-full flex flex-col">
          <MenuBar />
          <main className="flex-1 relative overflow-hidden">
            <Desktop />
          </main>
          <Dock />
        </div>

        <Spotlight isOpen={isSpotlightOpen} onClose={() => setIsSpotlightOpen(false)} />
        <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} />
        <Toast />

        {/* macOS Sequoia: iPhone Mirroring */}
        <IPhoneMirroring isOpen={isPhoneMirroringOpen} onClose={() => setIsPhoneMirroringOpen(false)} />

        {/* iOS 18: Lock Screen */}
        <LockScreen isLocked={isLocked} onUnlock={() => setIsLocked(false)} />
      </div>
    </ErrorBoundary>
  );
}

