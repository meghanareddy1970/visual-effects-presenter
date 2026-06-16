import React, { useState, useEffect, useRef } from 'react';
import { 
  Snowflake, 
  Activity, 
  Timer, 
  RotateCcw, 
  Sparkles, 
  Terminal, 
  Sliders,
  ChevronRight,
  Info,
  Maximize2,
  Compass,
  Layers,
  SlidersHorizontal,
  FolderSync
} from 'lucide-react';

interface Particle {
  id: string;
  x: number; // percentage horizontal position (2% to 98%)
  size: number; // in pixels
  speed: number; // animation duration in seconds
  sway: number; // lateral sway translate pixel amount
  rot: number; // target rotation degree
  color1: string; // gradient start
  color2: string; // gradient end
  opacity: number;
  delay: number;
  balloonType?: 'round' | 'pointed' | 'oval';
  stringLength?: number;
}

interface LogEntry {
  id: string;
  timestamp: string;
  type: 'info' | 'system' | 'success' | 'warning';
  message: string;
}

export default function App() {
  // Primary simulation states
  const [activeSimulation, setActiveSimulation] = useState<'snowflakes' | 'balloons' | null>(null);
  const [density, setDensity] = useState<'moderate' | 'high' | 'heavy'>('moderate');
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [simulationTimeRemaining, setSimulationTimeRemaining] = useState<number>(0); // in ms
  const [particles, setParticles] = useState<Particle[]>([]);
  const [systemLogs, setSystemLogs] = useState<LogEntry[]>([
    {
      id: 'init',
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      message: 'Natural Atmos Core connected. Core telemetry initialized.'
    }
  ]);
  const [showFullscreen, setShowFullscreen] = useState<boolean>(true);

  // Animation and spawning interval references
  const spawnTimerRef = useRef<NodeJS.Timeout | null>(null);
  const tickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const particleIdIncrement = useRef<number>(0);

  // Formatted timer calculation helper
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);
    return `${seconds}.${milliseconds < 10 ? '0' : ''}${milliseconds}s`;
  };

  // Helper to add custom system log logs
  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }) + '.' + String(new Date().getMilliseconds()).padStart(3, '0');

    setSystemLogs(prev => [
      { id: `${Date.now()}-${Math.random()}`, timestamp, type, message },
      ...prev.slice(0, 19) // Keep last 20 events
    ]);
  };

  // Handler for clearing active simulations immediately
  const handleReset = () => {
    if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
    if (tickTimerRef.current) clearInterval(tickTimerRef.current);
    
    setActiveSimulation(null);
    setSimulationTimeRemaining(0);
    setParticles([]);
    addLog('Workspace parameters restored to baseline. Particles discharged.', 'warning');
  };

  // Generate individual custom particle
  const createParticle = (type: 'snowflakes' | 'balloons'): Particle => {
    particleIdIncrement.current += 1;
    const xPos = Math.random() * 92 + 4; // Avoid spawning directly clipped at edges

    if (type === 'snowflakes') {
      // Medium size snowflake range increased by 50%: 27px - 48px
      const size = Math.random() * 21 + 27;
      // Duration range: 3.2s - 4.8s, influenced by speedMultiplier
      const speed = (Math.random() * 1.6 + 3.2) / speedMultiplier;
      const sway = Math.random() * 40 + 25; // lateral sway in px
      const rot = Math.random() * 240 + 60; // rotation degree
      const opacity = Math.random() * 0.3 + 0.65; // High sparkle 0.65 to 0.95 opacity range

      // Bright, hyper-luminous icy and frosted white/blue reflections to shine like genuine ice
      const iceColors = [
        { c1: '#FFFFFF', c2: '#E0F2FE' }, // Ice Cap Diamond (Crystal White to Blue Gleam)
        { c1: '#F0FDFA', c2: '#99F6E4' }, // Glacier Aurora Mint
        { c1: '#E0E7FF', c2: '#C7D2FE' }, // Frost Violet Dawn
        { c1: '#F0F9FF', c2: '#BAE6FD' }, // Luminous Sky Frost
        { c1: '#F8FAFC', c2: '#CBD5E1' }  // Liquid Silver Sparkle
      ];
      const colorSet = iceColors[Math.floor(Math.random() * iceColors.length)];

      return {
        id: `sf-${particleIdIncrement.current}`,
        x: xPos,
        size,
        speed,
        sway,
        rot,
        color1: colorSet.c1,
        color2: colorSet.c2,
        opacity,
        delay: 0
      };
    } else {
      // Medium size balloon range: 34px - 48px
      const size = Math.random() * 12 + 36;
      // Rising speed range: 3.5s - 4.9s
      const speed = (Math.random() * 1.4 + 3.5) / speedMultiplier;
      const sway = Math.random() * 50 + 20; // wobble sway amount
      const rot = Math.random() * 16 - 8; // gentle resting tilt angle
      const stringLength = Math.random() * 15 + 25;

      // Full-spectrum vibrant colors: red, blue, pink, green, yellow, purple, orange, black, violet, skyblue, etc.
      const vibrantBalloonColors = [
        { c1: '#FF6B6B', c2: '#DC2626' }, // Vibrant Red
        { c1: '#60A5FA', c2: '#1D4ED8' }, // Vibrant Blue
        { c1: '#F472B6', c2: '#BE185D' }, // Romantic Pink
        { c1: '#34D399', c2: '#059669' }, // Emerald Green
        { c1: '#FDE047', c2: '#CA8A04' }, // Sunny Yellow
        { c1: '#A78BFA', c2: '#6D28D9' }, // Royal Purple
        { c1: '#FB923C', c2: '#C2410C' }, // Tangy Orange
        { c1: '#6B7280', c2: '#111827' }, // Deep Metallic Black
        { c1: '#C084FC', c2: '#7C3AED' }, // Celestial Violet
        { c1: '#38BDF8', c2: '#0284C7' }, // Luminous Sky Blue
        { c1: '#2DD4BF', c2: '#0D9488' }, // Mint Teal
        { c1: '#A3E635', c2: '#4D7C0F' }, // Radioactive Lime
        { c1: '#F472B6', c2: '#DB2777' }  // Magenta Berry
      ];
      const colorSet = vibrantBalloonColors[Math.floor(Math.random() * vibrantBalloonColors.length)];
      const balloonTypes: ('round' | 'pointed' | 'oval')[] = ['round', 'pointed', 'oval'];

      return {
        id: `bl-${particleIdIncrement.current}`,
        x: xPos,
        size,
        speed,
        sway,
        rot,
        color1: colorSet.c1,
        color2: colorSet.c2,
        opacity: 0.94,
        delay: 0,
        balloonType: balloonTypes[Math.floor(Math.random() * balloonTypes.length)],
        stringLength
      };
    }
  };

  // Launch a simulation
  const startSimulation = (type: 'snowflakes' | 'balloons') => {
    // Clear any active state/timers first
    if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
    if (tickTimerRef.current) clearInterval(tickTimerRef.current);

    setParticles([]);
    setActiveSimulation(type);
    setSimulationTimeRemaining(5000); // exactly 5.0 seconds duration
    addLog(`Deploying simulated ${type.toUpperCase()} particles overlay.`, 'system');

    // Spawn rate based on density configuration
    let spawnIntervalMs = 150;
    let initialCount = 10;
    if (density === 'high') {
      spawnIntervalMs = 85;
      initialCount = 18;
    } else if (density === 'heavy') {
      spawnIntervalMs = 45;
      initialCount = 28;
    }

    // Generate immediate initial wave
    const initialWave: Particle[] = [];
    for (let i = 0; i < initialCount; i++) {
      initialWave.push(createParticle(type));
    }
    setParticles(initialWave);
    addLog(`Dispensed initial wave of ${initialCount} seeds to the canvas.`, 'info');

    // Spawning interval loop
    spawnTimerRef.current = setInterval(() => {
      setParticles(prev => {
        // Keep active bounds to prune old out-of-screen particles periodically
        const cleaned = prev.filter(p => !p.id.includes('expired'));
        return [...cleaned, createParticle(type)];
      });
    }, spawnIntervalMs);

    // Main 10ms countdown timer tick
    const startTimeStamp = Date.now();
    tickTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeStamp;
      const remaining = Math.max(0, 5000 - elapsed);
      
      setSimulationTimeRemaining(remaining);

      if (remaining <= 0) {
        // Halt spawning strictly at 5.0 seconds
        if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
        if (tickTimerRef.current) clearInterval(tickTimerRef.current);
        
        setActiveSimulation(null);
        addLog(`Simulation interval expired (5.0s limit reached). Emitter power-down completed.`, 'success');
      }
    }, 10);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
      if (tickTimerRef.current) clearInterval(tickTimerRef.current);
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#F7F3F0] text-[#2D2D2A] flex flex-row antialiased selection:bg-[#E5E1DA] selection:text-[#2D2D2A] overflow-x-hidden font-sans">
      
      {/* Simulation Overlay Box (Full View or Boundary Frame) */}
      <div 
        id="simulation-canvas-wrapper"
        className={`pointer-events-none fixed inset-0 z-40 transition-all duration-500 overflow-hidden ${
          showFullscreen ? 'w-full h-full' : 'max-w-5xl mx-auto rounded-2xl border border-[#E5E1DA] shadow-inner my-12 h-[calc(100vh-6rem)] overflow-hidden bg-white/10 backdrop-blur-[1px]'
        }`}
      >
        <div className="relative w-full h-full">
          {particles.map((particle) => (
            <div
              key={particle.id}
              className={`absolute top-0 pointer-events-none ${
                activeSimulation === 'snowflakes' || particle.id.startsWith('sf-') 
                  ? 'animate-snowflake' 
                  : 'animate-balloon'
              }`}
              style={{
                left: `${particle.x}%`,
                width: `${particle.size}px`,
                height: `${particle.size}px`,
                opacity: particle.opacity,
                '--fall-duration': `${particle.speed}s`,
                '--rise-duration': `${particle.speed}s`,
                '--sway-amount': `${particle.sway}px`,
                '--drift-amount': `${particle.sway}px`,
                '--rot-amount': `${particle.rot}deg`,
                '--max-opacity': particle.opacity,
                '--tilt-start': `${particle.rot}deg`,
                '--tilt-end': `${particle.rot * -0.6}deg`
              } as React.CSSProperties}
            >
              {/* RENDER SNOWFLAKE */}
              {particle.id.startsWith('sf-') ? (
                <div className="w-full h-full flex items-center justify-center filter drop-shadow-[0_0_8px_rgba(255,255,255,0.9)] drop-shadow-[0_2px_5px_rgba(186,230,253,0.6)]">
                  <svg 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.75"
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                    className="w-full h-full transform transition-transform"
                    style={{
                      color: particle.color1,
                    }}
                  >
                    {Math.round(particle.size) % 2 === 0 ? (
                      <>
                        <line x1="12" y1="2" x2="12" y2="22" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                        <line x1="4.93" y1="19.07" x2="19.07" y2="4.93" />
                        <path d="M12 5l3 3m-6 0l3-3" />
                        <path d="M12 19l3-3m-6 0l3 3" />
                        <path d="M5 12l3 3m0-6L5 12" />
                        <path d="M19 12l-3 3m0-6l3 3" />
                      </>
                    ) : (
                      <>
                        <line x1="12" y1="2" x2="12" y2="22" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                        <line x1="4.93" y1="19.07" x2="19.07" y2="4.93" />
                        <circle cx="12" cy="12" r="2.5" fill="none" strokeWidth="1" />
                        <polyline points="10,6 12,4 14,6" />
                        <polyline points="10,18 12,20 14,18" />
                        <polyline points="6,10 4,12 6,14" />
                        <polyline points="18,10 20,12 18,14" />
                      </>
                    )}
                  </svg>
                </div>
              ) : (
                /* RENDER BALLOON */
                <div 
                  className="relative flex flex-col items-center select-none"
                  style={{
                    width: `${particle.size}px`,
                    height: `${particle.size * 1.3}px`
                  }}
                >
                  <svg 
                    viewBox="0 0 100 130" 
                    className="w-full h-full filter drop-shadow-[0_2px_4px_rgba(45,45,42,0.15)]"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <radialGradient id={`balloon-grad-${particle.id}`} cx="35%" cy="30%" r="65%">
                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
                        <stop offset="35%" stopColor={particle.color1} />
                        <stop offset="100%" stopColor={particle.color2} />
                      </radialGradient>
                    </defs>

                    {particle.balloonType === 'oval' ? (
                      <ellipse cx="50" cy="50" rx="35" ry="48" fill={`url(#balloon-grad-${particle.id})`} />
                    ) : particle.balloonType === 'pointed' ? (
                      <path d="M50 0 C22 0 18 35 18 55 C18 72 35 88 50 88 C65 88 82 72 82 55 C82 35 78 0 50 0 Z" fill={`url(#balloon-grad-${particle.id})`} />
                    ) : (
                      <circle cx="50" cy="50" r="42" fill={`url(#balloon-grad-${particle.id})`} />
                    )}

                    <polygon points="46,90 54,90 50,82" fill={particle.color2} />

                    <path 
                      d="M50,90 Q47,100 52,110 T49,128" 
                      fill="none" 
                      stroke="#8C8882" 
                      strokeWidth="2" 
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Styled Theme Left Panel - Elegant Visual Aside */}
      <aside className="hidden lg:flex w-20 border-r border-[#E5E1DA] flex-col items-center justify-between py-8 bg-[#FBF9F7] shrink-0">
        <div className="flex flex-col items-center gap-8">
          {/* Logo Monogram */}
          <div className="w-10 h-10 border border-[#2D2D2A] flex items-center justify-center font-serif italic text-lg text-[#2D2D2A] bg-white select-none shadow-xs">
            A
          </div>
          <div className="h-px w-8 bg-[#E5E1DA]"></div>
          
          {/* Vertical Label */}
          <div className="text-[10px] uppercase tracking-[0.25em] text-[#5A5A40] font-semibold [writing-mode:vertical-lr] transform rotate-180 select-none opacity-80 py-4">
            Atmospheric control
          </div>
        </div>

        {/* Technical Label */}
        <div className="text-[9px] font-mono text-[#5A5A40]/60 tracking-wider">
          V2.04
        </div>
      </aside>

      {/* Flexible Primary Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* Navigation Bar Header */}
        <nav className="h-20 px-6 sm:px-12 flex items-center justify-between border-b border-[#E5E1DA] bg-[#FBF9F7]/70 backdrop-blur-xs select-none">
          <div className="flex items-center gap-8 sm:gap-12">
            <span className="text-[11px] uppercase tracking-[0.3em] font-bold text-[#5A5A40]">
              Simulation Control
            </span>
            
            <div className="hidden sm:flex gap-8 text-[10px] uppercase tracking-[0.15em] text-[#2D2D2A]/60 font-semibold">
              <span className="flex items-center gap-1.5"><Compass className="w-3 h-3 stroke-[1.5]" /> Diagnostics</span>
              <span className="flex items-center gap-1.5"><Layers className="w-3 h-3 stroke-[1.5]" /> Telemetry</span>
              <span className="flex items-center gap-1.5"><Terminal className="w-3 h-3 stroke-[1.5]" /> Event Logs</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 text-[10px] uppercase tracking-[0.15em] text-[#2D2D2A]/85 font-medium bg-[#EFECE9] px-3.5 py-1.5 rounded-full border border-[#DEDAD4]">
            <span className={`w-1.5 h-1.5 rounded-full ${activeSimulation ? 'bg-amber-500 animate-pulse' : 'bg-emerald-600'}`}></span>
            <span>{activeSimulation ? 'Active Wave' : 'System nominal'}</span>
          </div>
        </nav>

        {/* Environmental Interface Showcase Segment */}
        <section className="bg-white/45 py-12 px-6 sm:px-12 lg:px-20 border-b border-[#E5E1DA]">
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif italic text-[#1A1A1A] leading-tight select-none">
              Environmental<br/>Interface
            </h1>
            
            <p className="text-[#5A5A40] text-xs sm:text-sm tracking-wide leading-relaxed opacity-95 max-w-lg mx-auto font-sans">
              Adjust the current workspace atmosphere by deploying simulated particles. 
              Each wave behaves naturally and conforms to professional spatial boundaries for exactly five seconds.
            </p>

            {/* Core Interaction Buttons */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
              
              {/* TRIGGER 1: Snowflakes */}
              <button 
                id="btn-snow"
                onClick={() => startSimulation('snowflakes')}
                disabled={activeSimulation !== null && activeSimulation !== 'snowflakes'}
                className={`relative px-10 py-4 border border-[#2D2D2A] text-[11px] uppercase tracking-[0.25em] font-bold transition-all duration-500 ease-out select-none cursor-pointer w-full sm:w-auto ${
                  activeSimulation === 'snowflakes'
                    ? 'bg-[#2D2D2A] text-[#F7F3F0] scale-[1.01] shadow-xs'
                    : activeSimulation !== null
                    ? 'border-[#E5E1DA] text-[#2D2D2A]/30 cursor-not-allowed'
                    : 'bg-transparent text-[#2D2D2A] hover:bg-[#2D2D2A] hover:text-[#F7F3F0]'
                }`}
              >
                <span className="flex items-center justify-center gap-2">
                  <Snowflake className={`w-3.5 h-3.5 ${activeSimulation === 'snowflakes' ? 'animate-spin' : ''}`} />
                  Snowflakes
                </span>
                {activeSimulation === 'snowflakes' && (
                  <span className="absolute -top-2 -right-2 bg-amber-600 text-white text-[8px] tracking-widest px-1.5 py-0.5 font-sans rounded">
                    ACTIVE
                  </span>
                )}
              </button>

              {/* TRIGGER 2: Balloons */}
              <button 
                id="btn-balloons"
                onClick={() => startSimulation('balloons')}
                disabled={activeSimulation !== null && activeSimulation !== 'balloons'}
                className={`relative px-10 py-4 border border-[#2D2D2A] text-[11px] uppercase tracking-[0.25em] font-bold transition-all duration-500 ease-out select-none cursor-pointer w-full sm:w-auto ${
                  activeSimulation === 'balloons'
                    ? 'bg-[#2D2D2A] text-[#F7F3F0] scale-[1.01] shadow-xs'
                    : activeSimulation !== null
                    ? 'border-[#E5E1DA] text-[#2D2D2A]/30 cursor-not-allowed'
                    : 'bg-transparent text-[#2D2D2A] hover:bg-[#2D2D2A] hover:text-[#F7F3F0]'
                }`}
              >
                <span className="flex items-center justify-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current inline-block" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2a6 6 0 0 0-6 6c0 4.17 3 7.5 6 10 3-2.5 6-5.83 6-10a6 6 0 0 0-6-6zm0 18v2M10 22h4" />
                  </svg>
                  Balloons
                </span>
                {activeSimulation === 'balloons' && (
                  <span className="absolute -top-2 -right-2 bg-amber-600 text-white text-[8px] tracking-widest px-1.5 py-0.5 font-sans rounded">
                    ACTIVE
                  </span>
                )}
              </button>

            </div>
          </div>
        </section>

        {/* Control Desk Grid: Sliders, Telemetry Dashboard & Logs */}
        <div className="flex-grow p-6 sm:p-12 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT STRIP: Configuration Sliders and Parameters (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            <div className="bg-[#FAF8F5] rounded-xl border border-[#E5E1DA] p-6 shadow-xs">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[#E5E1DA] mb-6">
                <SlidersHorizontal className="w-4 h-4 text-[#5A5A40]" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-[#2D2D2A]">
                  Atmospheric Settings
                </h2>
              </div>

              <div className="space-y-6">
                
                {/* Density Setup */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#5A5A40]">
                      Emitter Density State
                    </label>
                    <span className="text-[10px] uppercase font-mono text-[#8C8882]">
                      Target: {density}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 p-1 bg-[#EFECE9] rounded-lg border border-[#DEDAD4]">
                    {(['moderate', 'high', 'heavy'] as const).map(d => (
                      <button
                        key={d}
                        onClick={() => {
                          setDensity(d);
                          addLog(`Emitter rate configured to ${d.toUpperCase()}.`, 'info');
                        }}
                        disabled={activeSimulation !== null}
                        className={`py-2 rounded text-[10px] font-bold tracking-widest transition-all cursor-pointer ${
                          density === d
                            ? 'bg-white text-[#2D2D2A] shadow-xs'
                            : 'text-[#2D2D2A]/60 hover:text-[#2D2D2A] disabled:opacity-50'
                        }`}
                      >
                        {d.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Velocity Multiplier */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label htmlFor="velocity-slider" className="text-[10px] font-bold uppercase tracking-wider text-[#5A5A40]">
                      Wind & Lift Velocity
                    </label>
                    <span className="font-mono text-xs font-bold text-[#2D2D2A] bg-white border border-[#E5E1DA] px-2 py-0.5 rounded shadow-2xs">
                      {speedMultiplier.toFixed(2)}x
                    </span>
                  </div>
                  
                  <input
                    id="velocity-slider"
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.25"
                    value={speedMultiplier}
                    disabled={activeSimulation !== null}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setSpeedMultiplier(val);
                      addLog(`Laminar vector flow adapted to ${val}x velocity.`, 'info');
                    }}
                    className="w-full accent-[#2D2D2A] mt-2 cursor-pointer h-1 bg-[#EFECE9] rounded appearance-none"
                  />
                  <div className="flex justify-between text-[9px] text-[#8C8882] font-mono mt-2">
                    <span>0.50x (Muted Draft)</span>
                    <span>1.00x (Neutral)</span>
                    <span>2.00x (High Velocity)</span>
                  </div>
                </div>

              </div>

              {/* Utility Panel Options */}
              <div className="border-t border-[#E5E1DA] mt-6 pt-5 flex flex-wrap gap-4 items-center justify-between">
                
                <button
                  onClick={() => {
                    setShowFullscreen(!showFullscreen);
                    addLog(`Fluid viewport bounds initialized: ${!showFullscreen ? 'Overlaying screen borders' : 'Confined within template container'}.`, 'system');
                  }}
                  className="px-4 py-2 rounded border border-[#2D2D2A] bg-white hover:bg-[#FBF9F7] text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3 text-[#5A5A40]" />
                  {showFullscreen ? "Confine Canvas" : "Span Fullscreen"}
                </button>

                <button
                  onClick={handleReset}
                  className="px-4 py-2 rounded bg-[#7E3B29] hover:bg-[#682F20] text-white text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset System
                </button>

              </div>

            </div>

            {/* Informational Panel */}
            <div className="bg-white/50 rounded-xl p-4 border border-[#E5E1DA] flex items-start gap-3">
              <Info className="w-4 h-4 text-[#5A5A40] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-[#2D2D2A]/90">Atmospheric Simulation Protocol</p>
                <p className="text-[11px] text-[#5A5A40]/80 leading-relaxed">
                  Both snowflakes and floatable balloons represent natural fluid equations. 
                  Clicking either initiator begins a 5.0 seconds persistent spawn. Emitters rest automatically while generated objects fly until they exit the viewport.
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT STRIP: Live Telemetry Stats & Raw Logs Console (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Live Telemetry Card */}
            <div className="bg-[#FAF8F5] rounded-xl border border-[#E5E1DA] p-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-[#E5E1DA] mb-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#2D2D2A]">
                  Sensor Telemetry
                </span>
                <span className="text-[9px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  REFRESH 60HZ
                </span>
              </div>

              {/* Grid of Stats */}
              <div className="grid grid-cols-2 gap-3">
                
                <div className="p-3 bg-white border border-[#E5E1DA] rounded-lg">
                  <span className="text-[9px] font-bold uppercase text-[#5A5A40]/60 block tracking-wider">Emitter State</span>
                  <span className="text-xs font-bold text-[#2D2D2A] block mt-1 tracking-wide">
                    {activeSimulation ? activeSimulation.toUpperCase() : 'STANDBY'}
                  </span>
                </div>

                <div className="p-3 bg-white border border-[#E5E1DA] rounded-lg">
                  <span className="text-[9px] font-bold uppercase text-[#5A5A40]/60 block tracking-wider">Duration Limit</span>
                  <span className="text-xs font-mono font-bold text-[#2D2D2A] block mt-1">
                    {simulationTimeRemaining > 0 ? formatTime(simulationTimeRemaining) : '0.00s'}
                  </span>
                </div>

                <div className="p-3 bg-white border border-[#E5E1DA] rounded-lg">
                  <span className="text-[9px] font-bold uppercase text-[#5A5A40]/60 block tracking-wider">Active Seeds</span>
                  <span className="text-sm font-mono font-bold text-[#2D2D2A] block mt-1">
                    {particles.length ? String(particles.length).padStart(3, '0') : '000'}
                  </span>
                </div>

                <div className="p-3 bg-white border border-[#E5E1DA] rounded-lg">
                  <span className="text-[9px] font-bold uppercase text-[#5A5A40]/60 block tracking-wider">Flow Model</span>
                  <span className="text-xs font-bold text-[#2D2D2A] block mt-1">
                    {activeSimulation === 'snowflakes' ? 'Standard Fall' : activeSimulation === 'balloons' ? 'Standard Rise' : 'Quiescent'}
                  </span>
                </div>

              </div>

              {/* Progress Bar of active 5s timer */}
              <div className="mt-5">
                <div className="flex justify-between items-center text-[9px] text-[#5A5A40] font-bold uppercase tracking-wider mb-1.5">
                  <span>Emission Period Progress</span>
                  <span className="font-mono">{simulationTimeRemaining > 0 ? `${((5000 - simulationTimeRemaining) / 5000 * 100).toFixed(0)}%` : '0%'}</span>
                </div>
                <div className="w-full bg-[#EFECE9] h-1.5 rounded-full overflow-hidden border border-[#DEDAD4]">
                  <div 
                    className="h-full bg-[#5A5A40] transition-all duration-75"
                    style={{ width: `${simulationTimeRemaining > 0 ? ((5000 - simulationTimeRemaining) / 5000) * 100 : 0}%` }}
                  />
                </div>
              </div>

            </div>

            {/* Custom Terminal Event Console */}
            <div className="bg-[#2D2D2A] text-[#F7F3F0] rounded-xl p-5 border border-[#1E1E1C] shadow-lg">
              <div className="flex items-center justify-between border-b border-[#41413C] pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-[#D4A359]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#E5E1DA]">
                    Atmos Core Trace Logs
                  </span>
                </div>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>

              {/* Logs Stream */}
              <div className="font-mono text-[10px] h-32 overflow-y-auto space-y-1.5 pr-1 text-[#C9C0B7] select-all">
                {systemLogs.map(log => {
                  let indicatorColor = 'text-[#BAC4B7]';
                  if (log.type === 'system') indicatorColor = 'text-[#D7C49E]';
                  if (log.type === 'success') indicatorColor = 'text-[#8A9A86]';
                  if (log.type === 'warning') indicatorColor = 'text-[#C97A64]';
                  
                  return (
                    <div key={log.id} className="flex items-start gap-1 leading-normal border-b border-white/[0.04] pb-1">
                      <span className="text-white/40 shrink-0">{log.timestamp}</span>
                      <span className="text-white/20 shrink-0">&gt;</span>
                      <span className={indicatorColor}>{log.message}</span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

        {/* Footer Area */}
        <footer className="h-24 px-6 sm:px-12 border-t border-[#E5E1DA] bg-[#FBF9F7]/90 flex items-center justify-between text-[10px] uppercase tracking-widest text-[#5A5A40] select-none shrink-0 w-full">
          <div>Coordinate: 40.7128 N, 74.0060 W</div>
          <div>© 2026 Atmos Orchestrator</div>
          <div className="hidden sm:block">Instance: Active-X1</div>
        </footer>

      </div>
    </div>
  );
}
