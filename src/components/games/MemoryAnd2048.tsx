import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

const MEMORY_SYMBOLS = ['★', '☀', '☾', '♫', '◈', '♣', '✿', '⚡'];

interface CardItem {
  id: number;
  symbol: string;
  flipped: boolean;
  matched: boolean;
}

function makeShuffledDeck(): CardItem[] {
  const pairs = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
  for (let i = pairs.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((symbol, idx) => ({ id: idx, symbol, flipped: false, matched: false }));
}

export function MemoryGame({ active }: { active: boolean }) {
  const [deck, setDeck] = useState<CardItem[]>(makeShuffledDeck);
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const matchedCount = deck.filter((c) => c.matched).length;
  const won = matchedCount === deck.length;

  const reset = () => {
    setDeck(makeShuffledDeck());
    setPicked([]);
    setMoves(0);
    setLocked(false);
  };

  const handleFlip = (id: number) => {
    if (!active || locked) return;
    const card = deck.find((c) => c.id === id);
    if (!card || card.flipped || card.matched) return;

    const nextDeck = deck.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    const nextPicked = [...picked, id];
    setDeck(nextDeck);
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      setMoves((m) => m + 1);
      const [aId, bId] = nextPicked;
      const a = nextDeck.find((c) => c.id === aId)!;
      const b = nextDeck.find((c) => c.id === bId)!;
      if (a.symbol === b.symbol) {
        setDeck((prev) =>
          prev.map((c) => (c.id === aId || c.id === bId ? { ...c, matched: true } : c))
        );
        setPicked([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setDeck((prev) =>
            prev.map((c) => (c.id === aId || c.id === bId ? { ...c, flipped: false } : c))
          );
          setPicked([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono text-sky-ink/80 tabular-nums">
        <span>Yurish: {moves} · Topildi: {matchedCount / 2}/{MEMORY_SYMBOLS.length}</span>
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

      <div className="grid grid-cols-4 gap-2 max-w-[360px] mx-auto">
        {deck.map((card) => {
          const show = !active ? card.id % 5 === 0 : card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(card.id)}
              className={`aspect-square text-2xl font-serif font-bold border transition-all flex items-center justify-center cursor-pointer ${
                card.matched
                  ? 'bg-sky-gold/90 text-sky-deep border-sky-gold'
                  : show
                    ? 'bg-paper text-ink border-sky-gold'
                    : 'bg-sky-surface text-sky-gold/50 border-sky-ink/20 hover:border-sky-gold'
              }`}
              aria-label={show ? card.symbol : 'Yopiq karta'}
            >
              {show ? card.symbol : '?'}
            </button>
          );
        })}
      </div>

      {won && (
        <p className="text-center text-sm font-serif font-semibold text-sky-gold">
          Tabriklaymiz! {moves} ta yurishda barcha juftlik topildi!
        </p>
      )}
    </div>
  );
}

// --- Full Real 2048 Game ---
const BEST_2048_KEY = 'vaqt_solnomasi_2048_best';

function emptyBoard(): number[][] {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandomTile(board: number[][]): number[][] {
  const next = board.map((r) => [...r]);
  const empty: Array<[number, number]> = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return next;
  const [rr, cc] = empty[Math.floor(Math.random() * empty.length)];
  next[rr][cc] = Math.random() < 0.88 ? 2 : 4;
  return next;
}

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const filtered = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < filtered.length; i += 1) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      out.push(merged);
      gained += merged;
      i += 1;
    } else {
      out.push(filtered[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained };
}

function tileStyle(val: number): string {
  switch (val) {
    case 0: return 'bg-sky-surface/70 text-transparent';
    case 2: return 'bg-[#F2EFE9] text-[#1A1918]';
    case 4: return 'bg-[#E8DEC8] text-[#1A1918]';
    case 8: return 'bg-[#D89A5B] text-[#F9F8F4]';
    case 16: return 'bg-[#C97B4B] text-[#F9F8F4]';
    case 32: return 'bg-[#B2543F] text-[#F9F8F4]';
    case 64: return 'bg-[#9E3A2F] text-[#F9F8F4]';
    case 128: return 'bg-[#C99B32] text-[#0B101B]';
    case 256: return 'bg-[#D4AD3E] text-[#0B101B]';
    default: return 'bg-[#1B3B6F] text-[#F9F8F4]';
  }
}

export function Game2048({ active }: { active: boolean }) {
  const [board, setBoard] = useState<number[][]>(() => addRandomTile(addRandomTile(emptyBoard())));
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(window.localStorage.getItem(BEST_2048_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const reset = () => {
    setBoard(addRandomTile(addRandomTile(emptyBoard())));
    setScore(0);
  };

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (!active) return;
      setBoard((prev) => {
        let gainedTotal = 0;
        let changed = false;
        const next = emptyBoard();

        if (dir === 'left' || dir === 'right') {
          for (let r = 0; r < 4; r += 1) {
            const src = dir === 'left' ? [...prev[r]] : [...prev[r]].reverse();
            const { row, gained } = slideRowLeft(src);
            const finalRow = dir === 'left' ? row : row.reverse();
            gainedTotal += gained;
            for (let c = 0; c < 4; c += 1) {
              next[r][c] = finalRow[c];
              if (next[r][c] !== prev[r][c]) changed = true;
            }
          }
        } else {
          for (let c = 0; c < 4; c += 1) {
            const col = [prev[0][c], prev[1][c], prev[2][c], prev[3][c]];
            const src = dir === 'up' ? col : col.reverse();
            const { row, gained } = slideRowLeft(src);
            const finalCol = dir === 'up' ? row : row.reverse();
            gainedTotal += gained;
            for (let r = 0; r < 4; r += 1) {
              next[r][c] = finalCol[r];
              if (next[r][c] !== prev[r][c]) changed = true;
            }
          }
        }

        if (!changed) return prev;
        if (gainedTotal > 0) {
          setScore((sc) => {
            const ns = sc + gainedTotal;
            setBest((b) => {
              const nb = Math.max(b, ns);
              try {
                window.localStorage.setItem(BEST_2048_KEY, String(nb));
              } catch {
                // ignore
              }
              return nb;
            });
            return ns;
          });
        }
        return addRandomTile(next);
      });
    },
    [active]
  );

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        move('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        move('right');
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        move('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        move('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, move]);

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

      <div className="grid grid-cols-4 gap-2 max-w-[330px] mx-auto bg-ink p-2.5 border border-sky-gold/30">
        {board.flat().map((val, i) => (
          <div
            key={i}
            className={`aspect-square flex items-center justify-center font-mono font-bold text-lg sm:text-xl tabular-nums transition-colors ${tileStyle(
              val
            )}`}
          >
            {val > 0 ? val : '0'}
          </div>
        ))}
      </div>

      {active && (
        <div className="flex flex-col items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => move('up')}
            className="w-11 h-9 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center cursor-pointer"
            aria-label="Yuqoriga surish"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => move('left')}
              className="w-11 h-9 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center cursor-pointer"
              aria-label="Chapga surish"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => move('down')}
              className="w-11 h-9 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center cursor-pointer"
              aria-label="Pastga surish"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => move('right')}
              className="w-11 h-9 bg-sky-surface border border-sky-ink/30 text-sky-ink flex items-center justify-center cursor-pointer"
              aria-label="O‘ngga surish"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
