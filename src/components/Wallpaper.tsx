import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GhostAtomRegistry } from '../core/GhostAtomRegistry';
import { SignalBus } from '../core/SignalBus';

import { Z_INDEX } from '../config/designTokens';

export const Wallpaper: React.FC<{ isOnline: boolean }> = ({ isOnline }) => {
  const [time, setTime] = useState(new Date());
  const [avgFitness, setAvgFitness] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const registry = GhostAtomRegistry.getInstance();
  const signalBus = SignalBus.getInstance();

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 60000);
    const unsubscribe = registry.onChange(() => {
      const atoms = registry.getAll();
      const totalFitness = atoms.reduce((acc, a) => acc + a.fitness, 0);
      setAvgFitness(atoms.length > 0 ? totalFitness / atoms.length : 1);
    });

    // Particle System
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: any[] = [];
    const particleCount = 50;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    class Particle {
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      color: string;

      constructor() {
        this.x = Math.random() * canvas!.width;
        this.y = Math.random() * canvas!.height;
        this.size = Math.random() * 2 + 1;
        this.speedX = Math.random() * 0.5 - 0.25;
        this.speedY = Math.random() * 0.5 - 0.25;
        this.color = 'rgba(255, 255, 255, 0.1)';
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x > canvas!.width) this.x = 0;
        else if (this.x < 0) this.x = canvas!.width;
        if (this.y > canvas!.height) this.y = 0;
        else if (this.y < 0) this.y = canvas!.height;
      }

      draw() {
        ctx!.fillStyle = this.color;
        ctx!.beginPath();
        ctx!.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.update();
        p.draw();
      });
      
      // Draw connections
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 150) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      
      animationFrameId = requestAnimationFrame(animate);
    };
    animate();

    // React to signals
    const unsubSignals = signalBus.subscribe('*', () => {
      // Add a burst of energy to particles
      particles.forEach(p => {
        p.speedX *= 1.5;
        p.speedY *= 1.5;
        setTimeout(() => {
          p.speedX /= 1.5;
          p.speedY /= 1.5;
        }, 500);
      });
    });

    return () => {
      clearInterval(timer);
      unsubscribe();
      unsubSignals();
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const hour = time.getHours();
  
  const theme = useMemo(() => {
    if (hour >= 5 && hour < 11) return 'morning';
    if (hour >= 11 && hour < 17) return 'day';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }, [hour]);

  const colors = useMemo(() => {
    const baseColors = {
      morning: { primary: 'var(--ghost-blue)', secondary: 'var(--amber)', accent: 'var(--bio-green)' },
      day: { primary: 'var(--ghost-blue)', secondary: 'var(--phantom-purple)', accent: 'var(--bio-green)' },
      evening: { primary: 'var(--phantom-purple)', secondary: 'var(--alert-coral)', accent: 'var(--amber)' },
      night: { primary: '#1a1a2e', secondary: '#0f0f1a', accent: 'var(--phantom-purple)' }
    };

    const current = baseColors[theme as keyof typeof baseColors];
    
    // Adjust based on system status
    if (!isOnline) {
      current.accent = 'var(--text-muted)';
    }
    
    if (avgFitness < 0.5) {
      current.primary = 'var(--alert-coral)';
    }

    return current;
  }, [theme, isOnline, avgFitness]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[var(--background)]" style={{ zIndex: Z_INDEX.wallpaper }}>
      <canvas ref={canvasRef} className="absolute inset-0 opacity-50" />
      <AnimatePresence mode="wait">
        <motion.div
          key={theme + isOnline + (avgFitness < 0.5)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 2 }}
          className="absolute inset-0"
        >
          {/* Dynamic Gradients */}
          <motion.div 
            animate={{ 
              scale: [1, 1.1, 1],
              x: [0, 50, 0],
              y: [0, -30, 0]
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] rounded-full blur-[150px] opacity-30"
            style={{ backgroundColor: colors.primary }}
          />
          
          <motion.div 
            animate={{ 
              scale: [1.1, 1, 1.1],
              x: [0, -40, 0],
              y: [0, 60, 0]
            }}
            transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-[-20%] right-[-10%] w-[80%] h-[80%] rounded-full blur-[150px] opacity-30"
            style={{ backgroundColor: colors.secondary }}
          />

          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.1, 0.2, 0.1]
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full blur-[120px]"
            style={{ backgroundColor: colors.accent }}
          />

          {/* Subtle Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]" 
               style={{ backgroundImage: 'radial-gradient(circle, var(--text-primary) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
