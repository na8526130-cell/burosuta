import React from 'react';
import { BRAWLER_MAP } from '../game/data';
import { BrawlerId } from '../game/types';

export const BrawlerPortrait: React.FC<{
  id: BrawlerId;
  className?: string;
}> = ({ id, className = 'w-12 h-12' }) => {
  const b = BRAWLER_MAP[id];
  return (
    <svg viewBox="0 0 80 80" className={className} aria-label={b.nameJa}>
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={b.rarityColor} />
          <stop offset="100%" stopColor={b.primaryColor} />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="76" height="76" rx="14" fill={`url(#bg-${id})`} stroke="#180c2e" strokeWidth="4" />
      <path d="M12 68 C16 48, 64 48, 68 68 Z" fill={b.secondaryColor} stroke="#180c2e" strokeWidth="3" />

      {id === 'rikot' && (
        <>
          <path d="M56 30 Q72 22 66 44 Q58 46 52 38 Z" fill="#9333ea" stroke="#180c2e" strokeWidth="3" />
          <circle cx="40" cy="39" r="19" fill="#ffcca8" stroke="#180c2e" strokeWidth="3.2" />
          <path d="M20 36 C22 14, 58 14, 60 36 Z" fill="#a855f7" stroke="#180c2e" strokeWidth="3" />
          <rect x="22" y="28" width="36" height="7" rx="3" fill="#22d3ee" stroke="#180c2e" strokeWidth="2.5" />
          <ellipse cx="33" cy="41" rx="4.2" ry="4.8" fill="#180c2e" />
          <ellipse cx="47" cy="41" rx="4.2" ry="4.8" fill="#180c2e" />
          <circle cx="34.5" cy="39.5" r="1.5" fill="#fff" />
          <circle cx="48.5" cy="39.5" r="1.5" fill="#fff" />
          <path d="M32 50 Q40 55 48 50" fill="none" stroke="#180c2e" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {id === 'kolton' && (
        <>
          <circle cx="40" cy="40" r="18.5" fill="#ffcca8" stroke="#180c2e" strokeWidth="3.2" />
          <path d="M18 33 L28 13 L56 17 L61 34 Z" fill="#ef4444" stroke="#180c2e" strokeWidth="3" strokeLinejoin="round" />
          <rect x="21" y="34" width="38" height="10" rx="3" fill="#180c2e" />
          <rect x="25" y="36" width="12" height="5" rx="1.5" fill="#38bdf8" />
          <rect x="43" y="36" width="12" height="5" rx="1.5" fill="#38bdf8" />
          <path d="M31 50 Q41 55 49 48" fill="none" stroke="#180c2e" strokeWidth="3" strokeLinecap="round" />
          <polygon points="40,56 44,64 36,64" fill="#facc15" stroke="#180c2e" strokeWidth="2" />
        </>
      )}

      {id === 'brudo' && (
        <>
          <circle cx="40" cy="42" r="20" fill="#ffcca8" stroke="#180c2e" strokeWidth="3.4" />
          <path d="M16 32 Q22 10 62 18 L58 34 Z" fill="#1e293b" stroke="#180c2e" strokeWidth="3" strokeLinejoin="round" />
          <path d="M26 37 L37 40" stroke="#180c2e" strokeWidth="4" strokeLinecap="round" />
          <path d="M54 37 L43 40" stroke="#180c2e" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="43" r="3.5" fill="#180c2e" />
          <circle cx="48" cy="43" r="3.5" fill="#180c2e" />
          <circle cx="40" cy="52" r="5" fill="none" stroke="#f59e0b" strokeWidth="3.4" />
        </>
      )}

      {id === 'dinabom' && (
        <>
          <circle cx="40" cy="41" r="18" fill="#ffcca8" stroke="#180c2e" strokeWidth="3.2" />
          <path d="M19 35 C20 14, 60 14, 61 35 Z" fill="#facc15" stroke="#180c2e" strokeWidth="3" />
          <circle cx="40" cy="24" r="6" fill="#fef08a" stroke="#180c2e" strokeWidth="2.5" />
          <circle cx="33" cy="41" r="4" fill="#180c2e" />
          <circle cx="47" cy="41" r="4" fill="#180c2e" />
          <path d="M22 48 Q40 68 58 48 Q52 44 40 48 Q28 44 22 48 Z" fill="#f8fafc" stroke="#180c2e" strokeWidth="3" />
        </>
      )}

      {id === 'piperla' && (
        <>
          <circle cx="40" cy="18" r="10" fill="#fde047" stroke="#180c2e" strokeWidth="3" />
          <circle cx="40" cy="41" r="18" fill="#ffcca8" stroke="#180c2e" strokeWidth="3.2" />
          <path d="M20 38 C20 18, 60 18, 60 38 Q48 31 40 31 Q32 31 20 38 Z" fill="#fde047" stroke="#180c2e" strokeWidth="3" />
          <rect x="33" y="21" width="14" height="6" rx="3" fill="#f43f5e" stroke="#180c2e" strokeWidth="2" />
          <ellipse cx="33" cy="42" rx="4" ry="4.5" fill="#180c2e" />
          <ellipse cx="47" cy="42" rx="4" ry="4.5" fill="#180c2e" />
          <circle cx="34" cy="40.5" r="1.4" fill="#fff" />
          <circle cx="48" cy="40.5" r="1.4" fill="#fff" />
          <path d="M35 51 Q40 54 45 51" fill="none" stroke="#e11d48" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {id === 'speek' && (
        <>
          <path d="M40 12 L47 26 L33 26 Z" fill="#ec4899" stroke="#180c2e" strokeWidth="2.8" />
          <path d="M26 20 L38 28 L29 33 Z" fill="#f472b6" stroke="#180c2e" strokeWidth="2.6" />
          <path d="M54 20 L42 28 L51 33 Z" fill="#f472b6" stroke="#180c2e" strokeWidth="2.6" />
          <circle cx="40" cy="43" r="19" fill="#22c55e" stroke="#180c2e" strokeWidth="3.2" />
          <ellipse cx="32" cy="41" rx="4.5" ry="5.5" fill="#180c2e" />
          <ellipse cx="48" cy="41" rx="4.5" ry="5.5" fill="#180c2e" />
          <circle cx="40" cy="51" r="4" fill="#180c2e" />
        </>
      )}
    </svg>
  );
};

export const TrophyIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path d="M8 6 H24 V14 C24 20 20 23 16 23 C12 23 8 20 8 14 Z" fill="#ffd000" stroke="#180c2e" strokeWidth="2.6" />
    <path d="M8 9 H4 C4 14 6 16 9 16" fill="none" stroke="#ff9d00" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M24 9 H28 C28 14 26 16 23 16" fill="none" stroke="#ff9d00" strokeWidth="2.8" strokeLinecap="round" />
    <rect x="13" y="22" width="6" height="4" fill="#e69500" stroke="#180c2e" strokeWidth="2" />
    <rect x="10" y="25" width="12" height="4" rx="1.5" fill="#ffd000" stroke="#180c2e" strokeWidth="2.2" />
    <path d="M12 10 H15 V18" fill="none" stroke="#fff9a8" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="13" fill="#ffbe0b" stroke="#180c2e" strokeWidth="2.8" />
    <circle cx="16" cy="16" r="9.5" fill="#ffe14a" stroke="#d97706" strokeWidth="2" />
    <polygon points="16,9 18,13.5 23,14 19.2,17.2 20.3,22 16,19.4 11.7,22 12.8,17.2 9,14 14,13.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
  </svg>
);

export const GemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <polygon points="16,3 27,11 23,28 9,28 5,11" fill="#22d3ee" stroke="#180c2e" strokeWidth="2.8" strokeLinejoin="round" />
    <polygon points="16,3 22,12 16,25 10,12" fill="#67e8f9" />
    <polygon points="16,3 27,11 22,12" fill="#cffafe" />
    <polygon points="16,25 23,28 27,11 22,12" fill="#0284c7" opacity="0.65" />
  </svg>
);

export const BlingIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <polygon points="16,3 28,16 16,29 4,16" fill="#ec4899" stroke="#180c2e" strokeWidth="2.8" strokeLinejoin="round" />
    <polygon points="16,7 23,16 16,25 9,16" fill="#f9a8d4" />
    <polygon points="16,7 23,16 16,16" fill="#fff" opacity="0.8" />
  </svg>
);

export const PowerPointIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect x="4" y="4" width="24" height="24" rx="7" fill="#c026d3" stroke="#180c2e" strokeWidth="2.8" />
    <path d="M18 7 L10 17 H16 L14 25 L22 15 H16 Z" fill="#fef08a" stroke="#180c2e" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const StarrDropIcon: React.FC<{ color?: string; className?: string }> = ({
  color = '#facc15',
  className = 'w-12 h-12',
}) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <polygon
      points="32,4 41,21 60,24 46,37 49,56 32,47 15,56 18,37 4,24 23,21"
      fill={color}
      stroke="#180c2e"
      strokeWidth="4.2"
      strokeLinejoin="round"
    />
    <polygon points="32,12 37,24 48,26 40,34 32,30" fill="#ffffff" opacity="0.45" />
    <ellipse cx="25" cy="31" rx="3.2" ry="4.5" fill="#180c2e" />
    <ellipse cx="39" cy="31" rx="3.2" ry="4.5" fill="#180c2e" />
    <path d="M27 39 Q32 43 37 39" fill="none" stroke="#180c2e" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const BrawlSkullIcon: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-label="ブロウアーク">
    <circle cx="50" cy="50" r="46" fill="#0d0d10" stroke="#ffd23f" strokeWidth="5" />
    <path
      d="M50 14 C72 14 85 29 85 50 C85 65 76 74 68 78 L68 83 C68 86 65 88 62 88 L38 88 C35 88 32 86 32 83 L32 78 C24 74 15 65 15 50 C15 29 28 14 50 14 Z"
      fill="#ffca18"
      stroke="#0d0d10"
      strokeWidth="3"
    />
    <ellipse cx="40" cy="27" rx="11" ry="6.5" fill="#fff7b2" opacity="0.92" transform="rotate(-18 40 27)" />
    <rect x="33" y="34" width="14" height="6" rx="3" fill="#0d0d10" transform="rotate(24 40 37)" />
    <rect x="53" y="34" width="14" height="6" rx="3" fill="#0d0d10" transform="rotate(-24 60 37)" />
    <circle cx="34" cy="56" r="10.5" fill="#0d0d10" />
    <circle cx="66" cy="56" r="10.5" fill="#0d0d10" />
    <polygon points="50,62 56,74 44,74" fill="#0d0d10" />
  </svg>
);

