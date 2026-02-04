
export interface GameObject {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  color: string;
  type: 'player' | 'enemy' | 'obstacle' | 'powerup';
}

export interface GameState {
  score: number;
  highScore: number;
  isGameOver: boolean;
  isPaused: boolean;
  gameStarted: boolean;
  speedMultiplier: number;
  isJumping: boolean;
  jumpCooldown: number;
}

export interface Comment {
  text: string;
  type: 'insult' | 'praise' | 'info';
}
