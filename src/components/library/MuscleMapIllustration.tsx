import type { BodyPart } from '../../types/fitness'

interface MuscleMapIllustrationProps {
  selected: BodyPart | 'All'
  onSelect: (part: BodyPart) => void
}

/**
 * Interactive dual-view (Front & Back) athletic anatomical muscle silhouette.
 * Clicking any highlighted muscle region selects that muscle group in the library.
 */
export function MuscleMapIllustration({
  selected,
  onSelect,
}: MuscleMapIllustrationProps) {
  const isLit = (part: BodyPart) =>
    selected === 'All' || selected === 'Full Body' || selected === part

  const fillFor = (part: BodyPart) =>
    selected === part
      ? 'rgba(184, 241, 53, 0.88)'
      : isLit(part)
        ? 'rgba(184, 241, 53, 0.35)'
        : 'rgba(255, 255, 255, 0.12)'

  const strokeFor = (part: BodyPart) =>
    selected === part ? '#d9f99d' : 'rgba(255, 255, 255, 0.25)'

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime-400">
            Anatomical Target
          </div>
          <div className="text-sm font-bold mt-0.5">
            {selected === 'All' ? 'Full Body Spectrum' : selected}
          </div>
        </div>
        <span className="text-[10px] text-[var(--ff-muted)] uppercase tracking-wider">
          Tap Zone
        </span>
      </div>

      <svg
        viewBox="0 0 260 190"
        className="w-full h-44 mx-auto select-none"
        aria-label="Interactive anatomical muscle map"
      >
        {/* === FRONT SILHOUETTE (x ~ 65) === */}
        <text x="65" y="12" textAnchor="middle" fill="#939cad" fontSize="8" fontWeight="700">
          ANTERIOR
        </text>
        {/* Head & Neck */}
        <circle cx="65" cy="28" r="9" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        {/* Shoulders */}
        <g onClick={() => onSelect('Shoulders')} className="cursor-pointer">
          <ellipse cx="43" cy="48" rx="8" ry="6" fill={fillFor('Shoulders')} stroke={strokeFor('Shoulders')} strokeWidth="1.2" />
          <ellipse cx="87" cy="48" rx="8" ry="6" fill={fillFor('Shoulders')} stroke={strokeFor('Shoulders')} strokeWidth="1.2" />
        </g>
        {/* Chest */}
        <g onClick={() => onSelect('Chest')} className="cursor-pointer">
          <path d="M49 44 Q65 42 81 44 L79 60 Q65 63 51 60 Z" fill={fillFor('Chest')} stroke={strokeFor('Chest')} strokeWidth="1.2" />
        </g>
        {/* Biceps */}
        <g onClick={() => onSelect('Biceps')} className="cursor-pointer">
          <rect x="35" y="55" width="9" height="22" rx="4" fill={fillFor('Biceps')} stroke={strokeFor('Biceps')} strokeWidth="1.1" />
          <rect x="86" y="55" width="9" height="22" rx="4" fill={fillFor('Biceps')} stroke={strokeFor('Biceps')} strokeWidth="1.1" />
        </g>
        {/* Forearms */}
        <g onClick={() => onSelect('Forearms')} className="cursor-pointer">
          <rect x="33" y="79" width="8" height="22" rx="4" fill={fillFor('Forearms')} stroke={strokeFor('Forearms')} strokeWidth="1.1" />
          <rect x="89" y="79" width="8" height="22" rx="4" fill={fillFor('Forearms')} stroke={strokeFor('Forearms')} strokeWidth="1.1" />
        </g>
        {/* Abs & Core */}
        <g onClick={() => onSelect('Abs and Core')} className="cursor-pointer">
          <rect x="53" y="63" width="24" height="32" rx="5" fill={fillFor('Abs and Core')} stroke={strokeFor('Abs and Core')} strokeWidth="1.2" />
        </g>
        {/* Quads */}
        <g onClick={() => onSelect('Quads')} className="cursor-pointer">
          <rect x="49" y="100" width="14" height="40" rx="6" fill={fillFor('Quads')} stroke={strokeFor('Quads')} strokeWidth="1.2" />
          <rect x="67" y="100" width="14" height="40" rx="6" fill={fillFor('Quads')} stroke={strokeFor('Quads')} strokeWidth="1.2" />
        </g>
        {/* Lower Front Legs */}
        <rect x="51" y="143" width="10" height="34" rx="5" fill="rgba(255,255,255,0.08)" />
        <rect x="69" y="143" width="10" height="34" rx="5" fill="rgba(255,255,255,0.08)" />

        {/* === BACK SILHOUETTE (x ~ 195) === */}
        <text x="195" y="12" textAnchor="middle" fill="#939cad" fontSize="8" fontWeight="700">
          POSTERIOR
        </text>
        <circle cx="195" cy="28" r="9" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        {/* Back / Lats */}
        <g onClick={() => onSelect('Back')} className="cursor-pointer">
          <path d="M177 44 L213 44 L206 78 L184 78 Z" fill={fillFor('Back')} stroke={strokeFor('Back')} strokeWidth="1.2" />
        </g>
        {/* Triceps */}
        <g onClick={() => onSelect('Triceps')} className="cursor-pointer">
          <rect x="165" y="54" width="9" height="22" rx="4" fill={fillFor('Triceps')} stroke={strokeFor('Triceps')} strokeWidth="1.1" />
          <rect x="216" y="54" width="9" height="22" rx="4" fill={fillFor('Triceps')} stroke={strokeFor('Triceps')} strokeWidth="1.1" />
        </g>
        {/* Glutes */}
        <g onClick={() => onSelect('Glutes')} className="cursor-pointer">
          <ellipse cx="187" cy="92" rx="10" ry="10" fill={fillFor('Glutes')} stroke={strokeFor('Glutes')} strokeWidth="1.2" />
          <ellipse cx="203" cy="92" rx="10" ry="10" fill={fillFor('Glutes')} stroke={strokeFor('Glutes')} strokeWidth="1.2" />
        </g>
        {/* Hamstrings */}
        <g onClick={() => onSelect('Hamstrings')} className="cursor-pointer">
          <rect x="179" y="105" width="13" height="35" rx="6" fill={fillFor('Hamstrings')} stroke={strokeFor('Hamstrings')} strokeWidth="1.2" />
          <rect x="198" y="105" width="13" height="35" rx="6" fill={fillFor('Hamstrings')} stroke={strokeFor('Hamstrings')} strokeWidth="1.2" />
        </g>
        {/* Calves */}
        <g onClick={() => onSelect('Calves')} className="cursor-pointer">
          <ellipse cx="186" cy="158" rx="6" ry="16" fill={fillFor('Calves')} stroke={strokeFor('Calves')} strokeWidth="1.2" />
          <ellipse cx="204" cy="158" rx="6" ry="16" fill={fillFor('Calves')} stroke={strokeFor('Calves')} strokeWidth="1.2" />
        </g>
      </svg>
    </div>
  )
}
