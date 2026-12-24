import { useEffect, useRef, useState } from 'react';
import { RotateCcw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

const BEST_KEY = 'vaqt_solnomasi_snake_best';
const GRID = 18;

export function SnakeGame({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef({
    snake: [
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
    ],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 13, y: 9 },
    score: 0,
    over: false,
  });

  const placeFood = (snake: Array<{ x: number; y: number }>) => {
    for (let i = 0; i < 60; i += 1) {
      const fx = Math.floor(Math.random() * GRID);
      const fy = Math.floor(Math.random() * GRID);
      if (!snake.some((p) => p.x === fx && p.y === fy)) {
        return { x: fx, y: fy };
      }
    }
    return { x: 2, y: 2 };
  };

  const reset = () => {
    const startSnake = [
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
    ];
    stateRef.current = {
      snake: startSnake,
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: placeFood(startSnake),
      score: 0,
      over: false,
    };
    setScore(0);
    setGameOver(false);
  };

  const setDir = (dx: number, dy: number) => {
    const cur = stateRef.current.dir;
    if (cur.x === -dx && cur.y === -dy) return;
    stateRef.current.nextDir = { x: dx, y: dy };
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setDir(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setDir(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setDir(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setDir(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cell = 20;

    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0E1C14';
      ctx.fillRect(0, 0, GRID * cell, GRID * cell);

      ctx.strokeStyle = 'rgba(130, 196, 138, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, GRID * cell);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(GRID * cell, i * cell);
        ctx.stroke();
      }

      // Food
      ctx.fillStyle = '#E07A22';
      ctx.beginPath();
      ctx.arc(s.food.x * cell + cell / 2, s.food.y * cell + cell / 2, 7, 0, Math.PI * 2);
      ctx.fill();

      // Snake
      s.snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#A9E89C' : '#63B86A';
        ctx.fillRect(seg.x * cell + 2, seg.y * cell + 2, cell - 4, cell - 4);
      });
    };

    draw();
    const timer = window.setInterval(() => {
      const s = stateRef.current;
      if (s.over) return;

      if (!active) {
        // Gentle preview auto-chase
        const head = s.snake[0];
        if (head.x < s.food.x && s.dir.x !== -1) s.nextDir = { x: 1, y: 0 };
        else if (head.x > s.food.x && s.dir.x !== 1) s.nextDir = { x: -1, y: 0 };
        else if (head.y < s.food.y && s.dir.y !== -1) s.nextDir = { x: 0, y: 1 };
        else if (head.y > s.food.y && s.dir.y !== 1) s.nextDir = { x: 0, y: -1 };
      }

      s.dir = s.nextDir;
      const nx = (s.snake[0].x + s.dir.x + GRID) % GRID;
      const ny = (s.snake[0].y + s.dir.y + GRID) % GRID;

      if (active && s.snake.some((seg) => seg.x === nx && seg.y === ny)) {
        s.over = true;
        setGameOver(true);
        return;
      }

      s.snake.unshift({ x: nx, y: ny });
      if (nx === s.food.x && ny === s.food.y) {
        s.food = placeFood(s.snake);
        if (active) {
          s.score += 10;
          setScore(s.score);
          setBest((prev) => {
            const next = Math.max(prev, s.score);
            try {
              window.localStorage.setItem(BEST_KEY, String(next));
            } catch {
              // ignore
            }
            return next;
          });
        } else if (s.snake.length > 8) {
          s.snake.pop();
        }
      } else {
        s.snake.pop();
      }

      draw();
    }, active ? 135 : 180);

    return () => window.clearInterval(timer);
  }, [active]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-sky-ink/80 tabular-nums">
        <span>Ball: {score} · Rekord: {best}</span>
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

      <div className="relative max-w-[360px] mx-auto">
        <canvas
          ref={canvasRef}
          width={360}
          height={360}
          className="w-full h-auto block border border-sky-gold/30"
          aria-label="Iloncha (Snake) o‘yini"
        />
        {gameOver && (
          <div className="absolute inset-0 bg-ink/85 flex flex-col items-center justify-center text-sky-ink p-4 text-center">
            <p className="font-serif text-2xl font-bold mb-1">O‘yin tugadi</p>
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

      {active && (
        <div className="flex flex-col items-center gap-1.5 pt-1 sm:hidden">
          <button
            type="button"
            onClick={() => setDir(0, -1)}
            className="w-11 h-10 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center"
            aria-label="Yuqoriga"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDir(-1, 0)}
              className="w-11 h-10 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center"
              aria-label="Chapga"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDir(0, 1)}
              className="w-11 h-10 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center"
              aria-label="Pastga"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDir(1, 0)}
              className="w-11 h-10 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center"
              aria-label="O‘ngga"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
