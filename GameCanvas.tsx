
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameObject, GameState } from '../types';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onCrash: (score: number) => void;
}

const LANES = [85, 180, 275];
const ROAD_WIDTH = 360;
const CANVAS_HEIGHT = 640;
const CAR_WIDTH = 58;
const CAR_HEIGHT = 94;

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setGameState, onCrash }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const [particles, setParticles] = useState<{x: number, y: number, s: number}[]>([]);
  
  const [player, setPlayer] = useState<GameObject>({
    x: LANES[1] - CAR_WIDTH / 2,
    y: CANVAS_HEIGHT - 160,
    width: CAR_WIDTH,
    height: CAR_HEIGHT,
    speed: 0,
    color: '#3b82f6',
    type: 'player'
  });

  const [enemies, setEnemies] = useState<GameObject[]>([]);
  const [roadOffset, setRoadOffset] = useState(0);

  const stateRef = useRef(gameState);
  useEffect(() => { stateRef.current = gameState; }, [gameState]);

  const moveLeft = useCallback(() => {
    setPlayer(prev => {
      const currentLaneIndex = LANES.indexOf(Math.round(prev.x + CAR_WIDTH / 2));
      if (currentLaneIndex > 0) return { ...prev, x: LANES[currentLaneIndex - 1] - CAR_WIDTH / 2 };
      return prev;
    });
  }, []);

  const moveRight = useCallback(() => {
    setPlayer(prev => {
      const currentLaneIndex = LANES.indexOf(Math.round(prev.x + CAR_WIDTH / 2));
      if (currentLaneIndex < LANES.length - 1) return { ...prev, x: LANES[currentLaneIndex + 1] - CAR_WIDTH / 2 };
      return prev;
    });
  }, []);

  const jump = useCallback(() => {
    if (stateRef.current.jumpCooldown <= 0 && !stateRef.current.isJumping) {
      setGameState(prev => ({ ...prev, isJumping: true, jumpCooldown: 140 }));
      setTimeout(() => setGameState(prev => ({ ...prev, isJumping: false })), 750);
    }
  }, [setGameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') moveLeft();
      if (e.key === 'ArrowRight') moveRight();
      if (e.key === ' ' || e.key === 'ArrowUp') jump();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moveLeft, moveRight, jump]);

  const update = useCallback(() => {
    if (!stateRef.current.gameStarted || stateRef.current.isGameOver || stateRef.current.isPaused) return;

    const currentSpeedMult = 1 + (stateRef.current.score / 4000); // Scaled faster
    const scrollSpeed = 10 * currentSpeedMult;

    setRoadOffset(prev => (prev + scrollSpeed) % 200);

    // Update Particles (Speed lines)
    if (Math.random() < 0.3) {
      setParticles(prev => [...prev, { 
        x: Math.random() * ROAD_WIDTH, 
        y: -20, 
        s: (10 + Math.random() * 10) * currentSpeedMult 
      }].slice(-20));
    }
    setParticles(prev => prev.map(p => ({ ...p, y: p.y + p.s })).filter(p => p.y < CANVAS_HEIGHT));

    setGameState(prev => ({
      ...prev,
      score: prev.score + (1.5 * currentSpeedMult),
      speedMultiplier: currentSpeedMult,
      jumpCooldown: Math.max(0, prev.jumpCooldown - 1)
    }));

    if (Math.random() < Math.min(0.05, 0.018 * currentSpeedMult)) {
      const laneIndex = Math.floor(Math.random() * LANES.length);
      const isObstacle = Math.random() > 0.82;
      setEnemies(prev => [...prev, {
        x: LANES[laneIndex] - CAR_WIDTH / 2,
        y: -150,
        width: CAR_WIDTH,
        height: isObstacle ? 45 : CAR_HEIGHT,
        speed: (5 + Math.random() * 4) * currentSpeedMult,
        color: isObstacle ? '#f97316' : `hsl(${Math.random() * 360}, 70%, 50%)`,
        type: isObstacle ? 'obstacle' : 'enemy'
      }]);
    }

    setEnemies(prev => {
      const updated = prev
        .map(enemy => ({ ...enemy, y: enemy.y + enemy.speed }))
        .filter(enemy => enemy.y < CANVAS_HEIGHT + 200);

      if (!stateRef.current.isJumping) {
        for (const enemy of updated) {
          const b = 12;
          if (player.x+b < enemy.x+enemy.width-b && player.x+player.width-b > enemy.x+b &&
              player.y+b < enemy.y+enemy.height-b && player.y+player.height-b > enemy.y+b) {
            onCrash(Math.floor(stateRef.current.score));
            return [];
          }
        }
      }
      return updated;
    });

    requestRef.current = requestAnimationFrame(update);
  }, [player, setGameState, onCrash]);

  useEffect(() => {
    if (gameState.gameStarted && !gameState.isGameOver && !gameState.isPaused) {
      requestRef.current = requestAnimationFrame(update);
    }
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [gameState.gameStarted, gameState.isGameOver, gameState.isPaused, update]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.getContext('2d')) return;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#171717';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Shoulders
    const ch = 100;
    for (let i = -ch; i < canvas.height + ch; i += ch) {
      const y = i + (roadOffset % ch);
      ctx.fillStyle = (Math.floor(y / ch) % 2 === 0) ? '#dc2626' : '#f8fafc';
      ctx.fillRect(0, y, 20, ch);
      ctx.fillRect(canvas.width - 20, y, 20, ch);
    }

    // Lane Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.setLineDash([80, 120]);
    ctx.lineDashOffset = -roadOffset;
    ctx.lineWidth = 8;
    [130, 230].forEach(lx => {
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, canvas.height); ctx.stroke();
    });

    // Speed Particles
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    particles.forEach(p => {
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 40); ctx.stroke();
    });

    const drawCar = (car: GameObject, isPlayer: boolean) => {
      ctx.save();
      if (isPlayer && gameState.isJumping) {
        const s = 1.35;
        ctx.translate(car.x + car.width/2, car.y + car.height/2);
        ctx.scale(s, s);
        ctx.translate(-(car.x + car.width/2), -(car.y + car.height/2));
        ctx.shadowBlur = 30; ctx.shadowColor = 'rgba(0,0,0,0.7)';
      }
      // Body
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(car.x, car.y, car.width, car.height, 12);
      ctx.fill();
      // Windows
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(car.x + 8, car.y + 20, car.width - 16, car.height - 50);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(car.x + 10, car.y + 25, car.width - 20, 15);
      // Lights
      ctx.fillStyle = isPlayer ? '#fef08a' : '#ef4444';
      const ly = isPlayer ? car.y : car.y + car.height - 8;
      ctx.fillRect(car.x + 8, ly, 12, 8);
      ctx.fillRect(car.x + car.width - 20, ly, 12, 8);
      ctx.restore();
    };

    enemies.forEach(e => {
      if (e.type === 'obstacle') {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(e.x, e.y, e.width, e.height);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
        ctx.strokeRect(e.x+4, e.y+4, e.width-8, e.height-8);
      } else drawCar(e, false);
    });
    drawCar(player, true);
  }, [player, enemies, roadOffset, gameState.isJumping, particles]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden">
      <div className="relative border-x-[16px] border-zinc-900 shadow-[0_0_120px_rgba(0,0,0,1)]">
        <canvas ref={canvasRef} width={ROAD_WIDTH} height={CANVAS_HEIGHT} className="block" />
        
        {/* Neon Speedometer */}
        <div className="absolute left-[-50px] top-1/2 -translate-y-1/2 h-64 w-6 bg-zinc-900/80 rounded-full border-2 border-zinc-700 p-1 flex flex-col justify-end backdrop-blur-md">
          <div 
            className="w-full rounded-full transition-all duration-300 shadow-[0_0_15px_currentColor]" 
            style={{ 
              height: `${Math.min(100, (gameState.speedMultiplier - 1) * 60)}%`,
              backgroundColor: gameState.speedMultiplier > 2 ? '#ef4444' : gameState.speedMultiplier > 1.5 ? '#eab308' : '#3b82f6',
              color: gameState.speedMultiplier > 2 ? '#ef4444' : gameState.speedMultiplier > 1.5 ? '#eab308' : '#3b82f6'
            }}
          />
          <div className="absolute bottom-[-30px] left-[-15px] text-[8px] text-zinc-500 pixel-font rotate-[-90deg] whitespace-nowrap">SPEED GAUGE</div>
        </div>
      </div>
      
      <div className="absolute bottom-8 left-0 right-0 flex justify-between px-6 pointer-events-none max-w-[500px] mx-auto z-20">
        <div className="flex gap-4 pointer-events-auto">
          <button onTouchStart={(e) => { e.preventDefault(); moveLeft(); }} className="w-20 h-20 bg-zinc-800/90 rounded-3xl border-b-8 border-black flex items-center justify-center text-white active:translate-y-2 active:border-b-0 transition-all shadow-2xl">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button onTouchStart={(e) => { e.preventDefault(); moveRight(); }} className="w-20 h-20 bg-zinc-800/90 rounded-3xl border-b-8 border-black flex items-center justify-center text-white active:translate-y-2 active:border-b-0 transition-all shadow-2xl">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <button onTouchStart={(e) => { e.preventDefault(); jump(); }} className={`pointer-events-auto w-24 h-24 rounded-[2rem] flex flex-col items-center justify-center text-white font-bold transition-all border-b-8 ${gameState.jumpCooldown > 0 ? 'bg-zinc-700 border-black opacity-50' : 'bg-blue-600 border-blue-900 active:translate-y-2 active:border-b-0 shadow-blue-500/20'}`}>
          <span className="text-sm pixel-font">JUMP</span>
          <span className="text-[10px] mt-1 opacity-70">{gameState.jumpCooldown > 0 ? 'COOLDOWN' : 'READY'}</span>
        </button>
      </div>
    </div>
  );
};

export default GameCanvas;
