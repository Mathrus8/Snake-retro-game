import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Globe,
  MousePointerClick,
  Pause,
  Star,
  X,
} from 'lucide-react';
import { LANGUAGE_LIST, TRANSLATIONS } from '../game/i18n';
import { PALETTE_CLASSES } from '../game/themeClasses';
import type { DeviceKind, LanguageId, PaletteId } from '../game/types';

interface TutorialOverlayProps {
  palette: PaletteId;
  deviceKind: DeviceKind;
  language: LanguageId;
  onLanguageChange: (lang: LanguageId) => void;
  onClose: (startPlaying?: boolean) => void;
  showStartButton?: boolean;
}

export function TutorialOverlay({
  palette,
  deviceKind,
  language,
  onLanguageChange,
  onClose,
  showStartButton = false,
}: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const t = PALETTE_CLASSES[palette];
  const tr = TRANSLATIONS[language];
  const isRtl = language === 'ar';

  const totalSteps = 4;
  const isFirst = step === 0;
  const isLast = step === totalSteps - 1;

  const gameSteps = [
    {
      title: tr.tutMoveTitle,
      icon:
        deviceKind === 'tablet' ? (
          <Gamepad2 className="h-7 w-7" />
        ) : (
          <MousePointerClick className="h-7 w-7" />
        ),
      body:
        deviceKind === 'mobile'
          ? tr.tutMoveMobile
          : deviceKind === 'tablet'
            ? tr.tutMoveTablet
            : tr.tutMoveDesktop,
      hint:
        deviceKind === 'desktop' ? tr.tutMoveHintDesktop : tr.tutMoveHintTouch,
    },
    {
      title: tr.tutEatTitle,
      icon: <Star className="h-7 w-7" />,
      body: tr.tutEatBody,
      hint: tr.tutEatHint,
    },
    {
      title: tr.tutAvoidTitle,
      icon: <Pause className="h-7 w-7" />,
      body: tr.tutAvoidBody,
      hint: tr.tutAvoidHint,
    },
  ];

  const isLanguageStep = step === 0;
  const activeGameStep = isLanguageStep ? null : gameSteps[step - 1];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={tr.tutorialAria}
      onClick={() => onClose(false)}
    >
      <div
        className={`w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 sm:p-6 shadow-2xl backdrop-blur-md flex flex-col gap-5 ${t.panelBg}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border shrink-0 ${t.box}`}
            >
              {isLanguageStep ? <Globe className="h-6 w-6" /> : activeGameStep?.icon}
            </div>
            <div>
              <div className={`font-mono text-xs font-semibold tabular-nums ${t.muted}`}>
                {tr.stepOf(step + 1, totalSteps)}
              </div>
              <h2 className="font-pixel text-2xl font-bold leading-tight">
                {isLanguageStep ? tr.tutLangTitle : activeGameStep?.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onClose(false)}
            aria-label={tr.closeTutorial}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${t.secondaryBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLanguageStep ? (
          <div className="flex flex-col gap-3">
            <p className={`text-sm font-medium leading-relaxed ${t.muted}`}>
              {tr.tutLangSubtitle}
            </p>
            <div
              className="grid grid-cols-2 gap-1.5"
              role="radiogroup"
              aria-label={tr.languageAria}
            >
              {LANGUAGE_LIST.map((lang) => {
                const active = language === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    lang={lang.id}
                    dir={lang.dir}
                    onClick={() => onLanguageChange(lang.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${
                      active ? `${t.segmentActive} border-transparent` : `${t.box} ${t.segmentIdle}`
                    }`}
                  >
                    <span className="truncate">{lang.nativeName}</span>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm sm:text-[15px] leading-relaxed font-medium">
              {activeGameStep?.body}
            </p>
            <div className={`rounded-lg border px-3 py-2 text-xs font-semibold ${t.box} ${t.muted}`}>
              {activeGameStep?.hint}
            </div>
          </>
        )}

        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-150 ${
                idx === step ? `w-6 ${t.dotActive}` : `w-1.5 ${t.dotIdle}`
              }`}
            />
          ))}
        </div>

        <div className={`flex items-center justify-between gap-2 border-t pt-4 ${t.divider}`}>
          <button
            type="button"
            onClick={() => (isFirst ? onClose(false) : setStep((s) => s - 1))}
            className={`inline-flex h-10 items-center justify-center gap-1 rounded-lg px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${t.secondaryBtn}`}
          >
            {isFirst ? (
              tr.skip
            ) : (
              <>
                {isRtl ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
                {tr.back}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onClose(showStartButton);
              } else {
                setStep((s) => s + 1);
              }
            }}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-5 font-pixel text-base font-bold transition-transform active:scale-95 whitespace-nowrap ${t.primaryBtn}`}
          >
            {isLast ? (
              showStartButton ? tr.play : tr.gotIt
            ) : (
              <>
                {tr.next}
                {isRtl ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
