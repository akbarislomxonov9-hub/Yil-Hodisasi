import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

export function PongGame({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scores, setScores] = useState({ player: 0, cpu: 0 });
  const [winner, setWinner] = useState<'player' | 'cpu' | null>(null);
  const stateRef = useRef({
    playerY: 120,
    cpuY: 120,
    ballX: 260,
    ballY: 150,
    vx: 4.1,
    vy: 2.7,
    pScore: 0,
    cScore: 0,
    up: false,
    down: false,
    ended: false,
  });

  const resetGame = () => {
    stateRef.current = {
      playerY: 120,
      cpuY: 120,
      ballX: 260,
      ballY: 150,
      vx: Math.random() > 0.5 ? 4.1 : -4.1,
      vy: (Math.random() * 2 - 1) * 3.1 || 2.5,
      pScore: 0,
      cScore: 0,
      up: false,
      down: false,
      ended: false,
    };
    setScores({ player: 0, cpu: 0 });
    setWinner(null);
  };

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        stateRef.current.up = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        stateRef.current.down = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') stateRef.current.up = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') stateRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 520;
    const H = 300;
    const padW = 10;
    const padH = 62;
    let raf = 0;

    const serveBall = (dir: number) => {
      const s = stateRef.current;
      s.ballX = W / 2;
      s.ballY = H / 2;
      s.vx = dir * 4.0;
      s.vy = (Math.random() * 2 - 1) * 2.8 || 2.1;
    };

    const tick = () => {
      const s = stateRef.current;
      if (!s.ended) {
        if (active) {
          if (s.up) s.playerY -= 6;
          if (s.down) s.playerY += 6;
        } else {
          // Demo auto-pilot in preview mode
          const target = s.ballY - padH / 2;
          s.playerY += (target - s.playerY) * 0.1;
        }
        s.playerY = Math.max(8, Math.min(H - padH - 8, s.playerY));

        const cpuCenter = s.cpuY + padH / 2;
        const cpuSpeed = active ? 3.55 : 3.2;
        if (cpuCenter < s.ballY - 8) s.cpuY += cpuSpeed;
        else if (cpuCenter > s.ballY + 8) s.cpuY -= cpuSpeed;
        s.cpuY = Math.max(8, Math.min(H - padH - 8, s.cpuY));

        s.ballX += s.vx;
        s.ballY += s.vy;

        if (s.ballY < 8 || s.ballY > H - 8) {
          s.vy = -s.vy;
          s.ballY = Math.max(8, Math.min(H - 8, s.ballY));
        }

        // Player paddle collision
        if (
          s.ballX - 7 <= 22 + padW &&
          s.ballX - 7 >= 16 &&
          s.ballY >= s.playerY &&
          s.ballY <= s.playerY + padH
        ) {
          s.vx = Math.min(8.2, Math.abs(s.vx) * 1.06);
          const rel = (s.ballY - (s.playerY + padH / 2)) / (padH / 2);
          s.vy = rel * 4.8;
        }

        // CPU paddle collision
        if (
          s.ballX + 7 >= W - 22 - padW &&
          s.ballX + 7 <= W - 16 &&
          s.ballY >= s.cpuY &&
          s.ballY <= s.cpuY + padH
        ) {
          s.vx = -Math.min(8.2, Math.abs(s.vx) * 1.06);
          const rel = (s.ballY - (s.cpuY + padH / 2)) / (padH / 2);
          s.vy = rel * 4.8;
        }

        if (s.ballX < 0) {
          if (active) {
            s.cScore += 1;
            setScores({ player: s.pScore, cpu: s.cScore });
            if (s.cScore >= 7) {
              s.ended = true;
              setWinner('cpu');
            }
          }
          serveBall(1);
        } else if (s.ballX > W) {
          if (active) {
            s.pScore += 1;
            setScores({ player: s.pScore, cpu: s.cScore });
            if (s.pScore >= 7) {
              s.ended = true;
              setWinner('player');
            }
          }
          serveBall(-1);
        }
      }

      // Draw CRT court
      ctx.fillStyle = '#0B101B';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(201, 178, 130, 0.32)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, 10);
      ctx.lineTo(W / 2, H - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Paddles
      ctx.fillStyle = '#F2EFE9';
      ctx.fillRect(22, s.playerY, padW, padH);
      ctx.fillStyle = '#C9B282';
      ctx.fillRect(W - 22 - padW, s.cpuY, padW, padH);

      // Ball
      ctx.fillStyle = '#F9F8F4';
      ctx.fillRect(s.ballX - 6, s.ballY - 6, 12, 12);

      // Score
      ctx.font = '700 28px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(242,239,233,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText(String(s.pScore), W / 2 - 48, 42);
      ctx.fillText(String(s.cScore), W / 2 + 48, 42);

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active]);

  const handlePointer = (clientY: number) => {
    if (!active || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const y = ((clientY - rect.top) / rect.height) * 300;
    stateRef.current.playerY = Math.max(8, Math.min(230, y - 31));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-sky-ink/80 tabular-nums">
        <span>Siz: {scores.player} — Raqib: {scores.cpu}</span>
        {active && (
          <button
            type="button"
            onClick={resetGame}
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
          onPointerMove={(e) => handlePointer(e.clientY)}
          onPointerDown={(e) => handlePointer(e.clientY)}
          className="w-full h-auto block border border-sky-gold/30 touch-none"
          aria-label="Pong stol tennisi o‘yini"
        />
        {winner && (
          <div className="absolute inset-0 bg-ink/80 flex flex-col items-center justify-center text-sky-ink p-4 text-center">
            <p className="font-serif text-2xl font-bold mb-2">
              {winner === 'player' ? 'G‘alaba! Siz yutdingiz!' : 'Raqib g‘olib bo‘ldi'}
            </p>
            <button
              type="button"
              onClick={resetGame}
              className="mt-2 px-5 py-2 text-xs font-medium bg-sky-gold text-sky-deep cursor-pointer"
            >
              Yana o‘ynash
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
