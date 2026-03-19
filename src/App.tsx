import React, { useState, useEffect } from 'react';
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
import { NotesAtom } from './core/NotesAtom';
import { TerminalAtom } from './core/TerminalAtom';
import { FinderAtom } from './core/FinderAtom';
import { SyncService } from './core/SyncService';
import { AccessControl } from './core/AccessControl';
import { Login } from './components/Login';

import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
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
    const notes = new NotesAtom();
    const terminal = TerminalAtom.getInstance();
    const finder = FinderAtom.getInstance();
    
    // Register core systems as atoms
    registry.register(signalBus);
    registry.register(bootDag);
    registry.register(aiGateway);
    registry.register(pipeline);
    registry.register(windowManager);
    registry.register(authGateway);
    registry.register(storage);
    registry.register(notes);
    registry.register(terminal);
    registry.register(finder);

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
    
    // Start systems
    evolution.start();
    bootDag.boot();
    syncService.start();

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSpotlightOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      evolution.stop();
    };
  }, []);

  return (
    <ErrorBoundary>
      <div className="w-screen h-screen overflow-hidden bg-[var(--background)] relative">
        {!isAuthenticated && <Login />}
        
        {/* Background Wallpaper */}
        <div className="absolute inset-0 z-0 pointer-events-none opacity-20 dark:opacity-10">
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-[var(--ghost-blue)] blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-[var(--phantom-purple)] blur-[120px]" />
        </div>

        <MenuBar />
        <Desktop />
        <Dock />
        <Spotlight isOpen={isSpotlightOpen} onClose={() => setIsSpotlightOpen(false)} />
      </div>
    </ErrorBoundary>
  );
}

