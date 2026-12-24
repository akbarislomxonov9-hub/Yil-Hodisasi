import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  alive: boolean;
}

const BRICK_COLORS = ['#9E3A2F', '#C99B32', '#2E6A4E', '#1B3B6F', '#5B3E6E'];

function buildBricks(): Brick[] {
  const rows = 5;
  const cols = 8;
  const list: Brick[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      list.push({
        x: 24 + c * 60,
        y: 36 + r * 22,
        w: 52,
        h: 15,
        color: BRICK_COLORS[r % BRICK_COLORS.length],
        alive: true,
      });
    }
  }
  return list;
}

export function BreakoutGame({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const stateRef = useRef({
    paddleX: 215,
    ballX: 260,
    ballY: 240,
    vx: 3.4,
    vy: -3.6,
    bricks: buildBricks(),
    left: false,
    right: false,
    score: 0,
    lives: 3,
    ended: false,
  });

  const reset = () => {
    stateRef.current = {
      paddleX: 215,
      ballX: 260,
      ballY: 240,
      vx: 3.4,
      vy: -3.6,
      bricks: buildBricks(),
      left: false,
      right: false,
      score: 0,
      lives: 3,
      ended: false,
    };
    setScore(0);
    setLives(3);
    setStatus('playing');
  };

  useEffect(() => {
    if (!active) return;
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        stateRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        stateRef.current.right = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stateRef.current.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stateRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 520;
    const H = 300;
    const padW = 90;
    let raf = 0;

    const tick = () => {
      const s = stateRef.current;
      if (!s.ended) {
        if (active) {
          if (s.left) s.paddleX -= 6.5;
          if (s.right) s.paddleX += 6.5;
        } else {
          s.paddleX += (s.ballX - padW / 2 - s.paddleX) * 0.14;
        }
        s.paddleX = Math.max(8, Math.min(W - padW - 8, s.paddleX));

        s.ballX += s.vx;
        s.ballY += s.vy;

        if (s.ballX < 8 || s.ballX > W - 8) s.vx = -s.vx;
        if (s.ballY < 8) s.vy = -s.vy;

        // Paddle bounce
        if (s.ballY >= H - 30 && s.ballY <= H - 16 && s.ballX >= s.paddleX && s.ballX <= s.paddleX + padW) {
          s.vy = -Math.abs(s.vy);
          const rel = (s.ballX - (s.paddleX + padW / 2)) / (padW / 2);
          s.vx = rel * 4.8;
        }

        // Bricks collision
        let remaining = 0;
        for (const b of s.bricks) {
          if (!b.alive) continue;
          remaining += 1;
          if (s.ballX >= b.x && s.ballX <= b.x + b.w && s.ballY >= b.y && s.ballY <= b.y + b.h) {
            b.alive = false;
            remaining -= 1;
            s.vy = -s.vy;
            if (active) {
              s.score += 15;
              setScore(s.score);
            }
            break;
          }
        }
        if (remaining === 0) {
          if (active) {
            s.ended = true;
            setStatus('won');
          } else {
            s.bricks = buildBricks();
          }
        }

        if (s.ballY > H) {
          if (active) {
            s.lives -= 1;
            setLives(s.lives);
            if (s.lives <= 0) {
              s.ended = true;
              setStatus('lost');
            }
          }
          s.ballX = W / 2;
          s.ballY = H - 60;
          s.vx = 3.3;
          s.vy = -3.6;
        }
      }

      ctx.fillStyle = '#0B101B';
      ctx.fillRect(0, 0, W, H);

      for (const b of s.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = 'rgba(249,248,244,0.22)';
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      ctx.fillStyle = '#F2EFE9';
      ctx.fillRect(s.paddleX, H - 24, padW, 10);

      ctx.fillStyle = '#C9B282';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, 7, 0, Math.PI * 2);
      ctx.fill();

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active]);

  const handlePointer = (clientX: number) => {
    if (!active || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 520;
    stateRef.current.paddleX = Math.max(8, Math.min(422, x - 45));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-sky-ink/80 tabular-nums">
        <span>Ball: {score} · Jon: {'♥'.repeat(Math.max(0, lives))}</span>
        {active && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 text-sky-gold hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Qayta boshlash</span>
          </button>
        )}
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={520}
          height={300}
          onPointerMove={(e) => handlePointer(e.clientX)}
          onPointerDown={(e) => handlePointer(e.clientX)}
          className="w-full h-auto block border border-sky-gold/30 touch-none"
          aria-label="G‘isht buzish (Breakout) o‘yini"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 bg-ink/85 flex flex-col items-center justify-center text-sky-ink p-4 text-center">
            <p className="font-serif text-2xl font-bold mb-1">
              {status === 'won' ? 'Barcha g‘ishtlar sindirildi!' : 'O‘yin tugadi'}
            </p>
            <p className="text-xs font-mono text-sky-gold mb-3">Natija: {score} ball</p>
            <button
              type="button"
              onClick={reset}
              className="px-5 py-2 text-xs font-medium bg-sky-gold text-sky-deep cursor-pointer"
            >
              Yana o‘ynash
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
