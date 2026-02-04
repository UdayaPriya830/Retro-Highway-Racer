
import React, { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameState } from './types';
import { getCommentary } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    highScore: parseInt(localStorage.getItem('highScore') || '0'),
    isGameOver: false,
    isPaused: false,
    gameStarted: false,
    speedMultiplier: 1,
    isJumping: false,
    jumpCooldown: 0
  });

  const [aiComment, setAiComment] = useState<string>("Ready to hit the gas?");
  const [loading, setLoading] = useState(false);

  const startGame = async () => {
    setLoading(true);
    const comment = await getCommentary(0, 'start');
    setAiComment(comment);
    setGameState({
      ...gameState,
      score: 0,
      isGameOver: false,
      gameStarted: true,
      isPaused: false,
      speedMultiplier: 1,
      jumpCooldown: 0
    });
    setLoading(false);
  };

  const handleCrash = async (finalScore: number) => {
    setGameState(prev => {
      const newHighScore = Math.max(prev.highScore, finalScore);
      localStorage.setItem('highScore', newHighScore.toString());
      return { ...prev, isGameOver: true, highScore: newHighScore };
    });
    const comment = await getCommentary(finalScore, 'crash');
    setAiComment(comment);
  };

  const shareScore = async () => {
    const text = `I just drove ${Math.floor(gameState.score)}m in Retro Highway Racer! Can you beat my high score of ${gameState.highScore}m?`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Retro Highway Racer', text: text, url: window.location.href });
      } catch (err) {
        navigator.clipboard.writeText(text);
        alert('Score copied to clipboard!');
      }
    } else {
      navigator.clipboard.writeText(text);
      alert('Score copied to clipboard!');
    }
  };

  useEffect(() => {
    if (gameState.gameStarted && !gameState.isGameOver && gameState.score > 0 && Math.floor(gameState.score) % 4000 === 0) {
      const fetchMilestone = async () => {
        const comment = await getCommentary(Math.floor(gameState.score), 'milestone');
        setAiComment(comment);
      };
      fetchMilestone();
    }
  }, [gameState.score, gameState.gameStarted, gameState.isGameOver]);

  return (
    <div className="relative w-full h-screen bg-black flex flex-col items-center justify-center overflow-hidden">
      <GameCanvas gameState={gameState} setGameState={setGameState} onCrash={handleCrash} />

      {/* Modern Neon HUD */}
      <div className="absolute top-0 w-full max-w-[500px] p-6 flex justify-between items-start pointer-events-none z-10">
        <div className="space-y-3">
          <div className="bg-zinc-900/90 p-4 rounded-2xl border-2 border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.3)] backdrop-blur-md">
            <div className="text-[9px] text-blue-400 mb-1 pixel-font tracking-tighter">DISTANCE</div>
            <div className="text-3xl text-white pixel-font tabular-nums">{Math.floor(gameState.score).toString().padStart(5, '0')}</div>
          </div>
          <div className="inline-block bg-blue-600 px-3 py-1 rounded-full text-[9px] text-white pixel-font animate-pulse">
            SPEED x{gameState.speedMultiplier.toFixed(1)}
          </div>
        </div>
        
        <div className="bg-zinc-900/90 p-4 rounded-2xl border-2 border-yellow-500 shadow-[0_0_20px_rgba(234,179,8,0.3)] backdrop-blur-md text-right">
          <div className="text-[9px] text-yellow-500 mb-1 pixel-font tracking-tighter">TOP RECORD</div>
          <div className="text-3xl text-yellow-400 pixel-font tabular-nums">{Math.floor(gameState.highScore).toString().padStart(5, '0')}</div>
        </div>
      </div>

      {/* Improved AI Chatter Bubble */}
      <div className="absolute top-32 md:top-20 w-[85%] max-w-sm bg-indigo-700/95 p-4 rounded-2xl border-2 border-indigo-400 text-[10px] text-white leading-relaxed text-center shadow-2xl z-20 transition-all">
        <span className="opacity-60 block mb-1 uppercase tracking-widest text-[8px]">AI Commentator</span>
        "{aiComment}"
      </div>

      {/* Full Overlay Screens */}
      {(!gameState.gameStarted || gameState.isGameOver) && (
        <div className="absolute inset-0 bg-black/95 flex items-center justify-center z-50 p-6 backdrop-blur-md">
          <div className="max-w-md w-full bg-zinc-900 border-b-8 border-zinc-800 p-10 rounded-[3rem] shadow-2xl text-center space-y-10">
            <div className="space-y-4">
              <h1 className="text-5xl text-white font-black italic tracking-tighter">
                <span className="text-blue-500">RETRO</span><br/>RACER
              </h1>
              <div className="text-zinc-500 text-[10px] pixel-font uppercase tracking-widest">High Speed Traffic Dodge</div>
            </div>
            
            {gameState.isGameOver ? (
              <div className="space-y-8">
                <div className="text-red-500 text-3xl pixel-font tracking-widest">WRECKED!</div>
                <div className="bg-black/40 py-8 rounded-[2rem] border border-white/5 shadow-inner space-y-2">
                  <div className="text-zinc-500 text-[10px] pixel-font">YOUR DISTANCE</div>
                  <div className="text-5xl text-white font-bold">{Math.floor(gameState.score)}m</div>
                </div>
                <button onClick={shareScore} className="text-blue-400 text-[10px] pixel-font flex items-center justify-center gap-2 mx-auto hover:text-white transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                  SHARE SCORE
                </button>
              </div>
            ) : (
              <div className="text-zinc-400 space-y-8 py-4">
                <p className="text-sm px-6 font-medium">Survive the highway and jump over barriers as you speed up!</p>
                <div className="grid grid-cols-2 gap-4 px-4">
                  <div className="p-4 bg-zinc-800 rounded-3xl border border-zinc-700">
                    <div className="text-blue-400 text-[9px] pixel-font mb-2">STEER</div>
                    <div className="text-white text-[9px]">TAP LEFT/RIGHT</div>
                  </div>
                  <div className="p-4 bg-zinc-800 rounded-3xl border border-zinc-700">
                    <div className="text-red-400 text-[9px] pixel-font mb-2">JUMP</div>
                    <div className="text-white text-[9px]">TAP ACTION BTN</div>
                  </div>
                </div>
              </div>
            )}

            <button onClick={startGame} disabled={loading} className="group relative w-full h-20 transition-all">
              <div className="absolute inset-0 bg-blue-700 rounded-full translate-y-3"></div>
              <div className="relative bg-blue-500 hover:bg-blue-400 text-white pixel-font text-lg py-6 rounded-full border-2 border-blue-300/30 group-active:translate-y-3 transition-transform">
                {loading ? "IGNITING..." : (gameState.isGameOver ? "RESTART" : "START ENGINE")}
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
