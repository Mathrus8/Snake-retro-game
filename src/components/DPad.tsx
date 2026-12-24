import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { TRANSLATIONS } from '../game/i18n';
import { PALETTE_CLASSES } from '../game/themeClasses';
import type { Direction, LanguageId, PaletteId } from '../game/types';

interface DPadProps {
  onDirection: (dir: Direction) => void;
  palette: PaletteId;
  language: LanguageId;
  disabled?: boolean;
}

export function DPad({ onDirection, palette, language, disabled = false }: DPadProps) {
  const t = TRANSLATIONS[language];
  const btnClass = `flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center rounded-xl border backdrop-blur-[2px] transition-all duration-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-25 select-none touch-none ${PALETTE_CLASSES[palette].dpadBtn}`;

  const trigger = (dir: Direction) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(8);
      } catch {
        // Ignore browsers blocking haptics
      }
    }
    onDirection(dir);
  };

  const preventContext = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div
      dir="ltr"
      className="grid grid-cols-3 grid-rows-3 gap-1.5 w-fit touch-none select-none opacity-65 transition-opacity duration-150 active:opacity-100 hover:opacity-95"
      role="group"
      aria-label={t.dpadAria}
      onContextMenu={preventContext}
    >
      <div className="pointer-events-none" />
      <button
        type="button"
        onPointerDown={trigger('UP')}
        onContextMenu={preventContext}
        disabled={disabled}
        aria-label={t.up}
        className={btnClass}
      >
        <ArrowUp className="h-6 w-6 stroke-[2.25]" />
      </button>
      <div className="pointer-events-none" />

      <button
        type="button"
        onPointerDown={trigger('LEFT')}
        onContextMenu={preventContext}
        disabled={disabled}
        aria-label={t.left}
        className={btnClass}
      >
        <ArrowLeft className="h-6 w-6 stroke-[2.25]" />
      </button>
      <div className="pointer-events-none" />
      <button
        type="button"
        onPointerDown={trigger('RIGHT')}
        onContextMenu={preventContext}
        disabled={disabled}
        aria-label={t.right}
        className={btnClass}
      >
        <ArrowRight className="h-6 w-6 stroke-[2.25]" />
      </button>

      <div className="pointer-events-none" />
      <button
        type="button"
        onPointerDown={trigger('DOWN')}
        onContextMenu={preventContext}
        disabled={disabled}
        aria-label={t.down}
        className={btnClass}
      >
        <ArrowDown className="h-6 w-6 stroke-[2.25]" />
      </button>
      <div className="pointer-events-none" />
    </div>
  );
}
