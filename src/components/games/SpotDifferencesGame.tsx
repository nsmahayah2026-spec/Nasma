import React, { useState, useCallback } from 'react';
import { Award, CheckCircle2, Eye, Lightbulb, Play, RotateCcw } from 'lucide-react';
import { SPOT_DIFFERENCE_SCENES, SpotSceneMeta } from '../../data/spotDifferencesData';
import { playGameTone } from '../../utils/gameAudio';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY';

interface SpotDifferencesGameProps {
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}

const SceneSvg: React.FC<{
  scene: SpotSceneMeta;
  side: 'A' | 'B';
  foundIds: string[];
  hintedId: string | null;
  onSpotClick: (diffId: string) => void;
  onMissClick: () => void;
}> = ({ scene, side, foundIds, hintedId, onSpotClick, onMissClick }) => {
  const isB = side === 'B';

  const renderSceneContent = () => {
    switch (scene.id) {
      case 'reading_room':
        return (
          <>
            {/* Room wall & floor */}
            <rect width="400" height="280" fill="#F4ECDC" />
            <rect y="210" width="400" height="70" fill="#DFC9AA" />
            <line x1="0" y1="210" x2="400" y2="210" stroke="#C5A982" strokeWidth="2" />

            {/* Window */}
            <rect x="42" y="42" width="72" height="90" rx="8" fill="#1E3048" stroke="#8A6B4A" strokeWidth="4" />
            <line x1="78" y1="42" x2="78" y2="132" stroke="#8A6B4A" strokeWidth="2.5" />
            <line x1="42" y1="87" x2="114" y2="87" stroke="#8A6B4A" strokeWidth="2.5" />
            {/* Diff 1: window_moon */}
            {!isB ? (
              <>
                <circle cx="94" cy="66" r="10" fill="#F8DF8B" />
                <circle cx="98" cy="64" r="8" fill="#1E3048" />
                <circle cx="60" cy="62" r="2" fill="#FFF7D6" />
              </>
            ) : (
              <>
                <circle cx="94" cy="66" r="10" fill="#F8DF8B" />
                <circle cx="58" cy="62" r="2.5" fill="#FFF7D6" />
                <circle cx="66" cy="108" r="2.5" fill="#FFF7D6" />
                <circle cx="98" cy="104" r="2" fill="#FFF7D6" />
              </>
            )}

            {/* Wall Clock - Diff 2: clock */}
            <circle cx="200" cy="52" r="21" fill="#FFFFFF" stroke="#5A4632" strokeWidth="3.5" />
            <circle cx="200" cy="52" r="2.5" fill="#355C4A" />
            {!isB ? (
              <>
                <line x1="200" y1="52" x2="200" y2="38" stroke="#26332D" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="200" y1="52" x2="212" y2="52" stroke="#9B3B48" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="200" y1="52" x2="188" y2="52" stroke="#26332D" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="200" y1="52" x2="208" y2="62" stroke="#9B3B48" strokeWidth="2" strokeLinecap="round" />
              </>
            )}

            {/* Bookshelf - Diff 3: books */}
            <rect x="148" y="132" width="104" height="8" rx="3" fill="#8A6B4A" />
            <rect x="158" y="96" width="14" height="36" rx="2" fill="#355C4A" />
            <rect x="174" y="101" width="13" height="31" rx="2" fill="#C47D4E" />
            <rect x="189" y="94" width="15" height="38" rx="2" fill="#4D7C8A" />
            {!isB ? (
              <rect x="206" y="99" width="14" height="33" rx="2" fill="#B56576" />
            ) : (
              <rect
                x="212"
                y="102"
                width="13"
                height="32"
                rx="2"
                fill="#5A8F73"
                transform="rotate(18 218 118)"
              />
            )}
            <circle cx="236" cy="121" r="9" fill="#E8A87C" />

            {/* Desk */}
            <rect x="92" y="196" width="216" height="10" rx="3" fill="#7D5D3F" />
            <rect x="108" y="206" width="10" height="44" fill="#694D33" />
            <rect x="282" y="206" width="10" height="44" fill="#694D33" />

            {/* Coffee Mug - Diff 4: mug */}
            <rect x="122" y="176" width="20" height="20" rx="4" fill="#FFFFFF" stroke="#5A4632" strokeWidth="2" />
            <path d="M142 181 C148 181 148 191 142 191" fill="none" stroke="#5A4632" strokeWidth="2" />
            {!isB ? (
              <>
                <path d="M128 171 Q125 164 130 158" fill="none" stroke="#8E9B95" strokeWidth="2" strokeLinecap="round" />
                <path d="M136 171 Q139 164 134 158" fill="none" stroke="#8E9B95" strokeWidth="2" strokeLinecap="round" />
              </>
            ) : (
              <circle cx="132" cy="186" r="4" fill="#C95B6B" />
            )}

            {/* Open Book on desk */}
            <path d="M174 195 L198 190 L224 195 L198 197 Z" fill="#FFFDF8" stroke="#8A6B4A" strokeWidth="1.5" />

            {/* Desk Lamp - Diff 5: lamp */}
            <rect x="312" y="188" width="26" height="8" rx="3" fill="#5A4632" />
            <line x1="325" y1="188" x2="325" y2="128" stroke="#5A4632" strokeWidth="4" />
            {!isB ? (
              <polygon points="304,132 346,132 338,100 312,100" fill="#E8A948" stroke="#8A6B4A" strokeWidth="2" />
            ) : (
              <>
                <polygon points="304,132 346,132 338,100 312,100" fill="#468189" stroke="#2D5A61" strokeWidth="2" />
                <circle cx="325" cy="138" r="3.5" fill="#E8A948" />
              </>
            )}

            {/* Rug - Diff 6: rug */}
            <ellipse cx="205" cy="245" rx="76" ry="20" fill="#B8D0C2" stroke="#355C4A" strokeWidth="2" />
            {!isB ? (
              <>
                <polygon points="175,245 185,238 195,245 185,252" fill="#355C4A" />
                <polygon points="205,245 215,238 225,245 215,252" fill="#355C4A" />
              </>
            ) : (
              <>
                <polygon points="165,245 174,239 183,245 174,251" fill="#9B3B48" />
                <polygon points="196,245 205,239 214,245 205,251" fill="#355C4A" />
                <polygon points="227,245 236,239 245,245 236,251" fill="#9B3B48" />
              </>
            )}
          </>
        );

      case 'morning_garden':
        return (
          <>
            {/* Sky & meadow */}
            <rect width="400" height="280" fill="#DCEFF7" />
            <path d="M0 190 Q200 165 400 190 L400 280 L0 280 Z" fill="#89B98C" />
            <path d="M0 225 Q200 212 400 230 L400 280 L0 280 Z" fill="#6EA373" />

            {/* Sun - Diff 1: sun */}
            <circle cx="335" cy="54" r="20" fill="#F7C948" />
            {!isB ? (
              <>
                <line x1="335" y1="24" x2="335" y2="31" stroke="#F7C948" strokeWidth="3" strokeLinecap="round" />
                <line x1="335" y1="77" x2="335" y2="84" stroke="#F7C948" strokeWidth="3" strokeLinecap="round" />
                <line x1="305" y1="54" x2="312" y2="54" stroke="#F7C948" strokeWidth="3" strokeLinecap="round" />
                <line x1="358" y1="54" x2="365" y2="54" stroke="#F7C948" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="335" cy="54" r="28" fill="none" stroke="#F7C948" strokeWidth="2.5" strokeDasharray="5 5" />
              </>
            )}

            {/* Cloud - Diff 2: cloud */}
            <g fill="#FFFFFF">
              <circle cx="62" cy="60" r="14" />
              <circle cx="80" cy="54" r="17" />
              <circle cx="98" cy="61" r="13" />
              {isB && <circle cx="48" cy="64" r="10" fill="#DCEFF7" />}
              {isB && (
                <path
                  d="M52 46 Q80 28 106 46"
                  fill="none"
                  stroke="#E88D72"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              )}
            </g>

            {/* Birds - Diff 3: birds */}
            <path d="M145 52 Q152 44 159 52 Q166 44 173 52" fill="none" stroke="#3B5360" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M175 64 Q180 58 185 64 Q190 58 195 64" fill="none" stroke="#3B5360" strokeWidth="2" strokeLinecap="round" />
            {!isB && (
              <path d="M156 38 Q161 32 166 38 Q171 32 176 38" fill="none" stroke="#3B5360" strokeWidth="2" strokeLinecap="round" />
            )}

            {/* Tree - Diff 4: tree_apples */}
            <rect x="314" y="160" width="16" height="58" rx="4" fill="#7D5B3E" />
            <circle cx="322" cy="140" r="38" fill="#467C56" />
            <circle cx="298" cy="150" r="24" fill="#528A62" />
            <circle cx="346" cy="150" r="24" fill="#528A62" />
            <circle cx="308" cy="136" r="5" fill="#D94E5C" />
            <circle cx="334" cy="130" r="5" fill="#D94E5C" />
            <circle cx="322" cy="154" r="5" fill="#D94E5C" />
            {isB && (
              <>
                <circle cx="342" cy="148" r="5" fill="#D94E5C" />
                <circle cx="298" cy="152" r="5" fill="#D94E5C" />
              </>
            )}

            {/* Wooden Bench */}
            <rect x="176" y="186" width="88" height="10" rx="2" fill="#9E734E" />
            <rect x="180" y="198" width="80" height="7" rx="2" fill="#8A613E" />
            <rect x="186" y="205" width="7" height="22" fill="#6F4C2F" />
            <rect x="247" y="205" width="7" height="22" fill="#6F4C2F" />

            {/* Bench Guest - Diff 5: bench_guest */}
            {!isB ? (
              <g>
                <circle cx="218" cy="173" r="9" fill="#4E5861" />
                <polygon points="210,168 214,158 219,166" fill="#4E5861" />
                <polygon points="218,166 223,158 226,168" fill="#4E5861" />
                <circle cx="215" cy="172" r="1.5" fill="#FFF" />
                <circle cx="221" cy="172" r="1.5" fill="#FFF" />
              </g>
            ) : (
              <g>
                <ellipse cx="212" cy="172" rx="8" ry="6" fill="#E8A948" />
                <ellipse cx="224" cy="172" rx="8" ry="6" fill="#E8A948" />
                <line x1="218" y1="165" x2="218" y2="180" stroke="#4A3525" strokeWidth="2.5" />
              </g>
            )}

            {/* Garden Flowers - Diff 6: flowers */}
            {[56, 82, 108].map((fx, idx) => (
              <g key={fx}>
                <line x1={fx} y1="215" x2={fx} y2="238" stroke="#355C4A" strokeWidth="2.5" />
                <circle
                  cx={fx}
                  cy="212"
                  r="8"
                  fill={!isB ? '#D96B84' : idx === 1 ? '#F2B705' : '#E06D53'}
                />
                <circle cx={fx} cy="212" r="3" fill="#FFF2B2" />
              </g>
            ))}
            {isB && (
              <g>
                <line x1="130" y1="218" x2="130" y2="238" stroke="#355C4A" strokeWidth="2.5" />
                <circle cx="130" cy="215" r="8" fill="#F2B705" />
                <circle cx="130" cy="215" r="3" fill="#FFF2B2" />
              </g>
            )}
          </>
        );

      case 'sunset_cove':
        return (
          <>
            {/* Sunset Sky */}
            <rect width="400" height="165" fill="#F5CFA8" />
            <rect y="110" width="400" height="55" fill="#F0B18B" />

            {/* Sun Set - Diff 1: sun_set */}
            <circle cx="196" cy={!isB ? 114 : 138} r="24" fill="#FFE28A" />

            {/* Sea & Beach */}
            <rect y="160" width="400" height="65" fill="#3D7A8A" />
            <path d="M0 222 Q200 205 400 225 L400 280 L0 280 Z" fill="#E7CFA4" />

            {/* Lighthouse - Diff 2: lighthouse */}
            <polygon points="62,190 102,190 92,98 72,98" fill="#FFFFFF" stroke="#4B5D67" strokeWidth="2" />
            <rect x="70" y="128" width="24" height="14" fill="#C94C4C" />
            <rect x="72" y="80" width="20" height="18" fill="#334E58" />
            <polygon points="68,80 96,80 82,66" fill="#C94C4C" />
            {!isB ? (
              <polygon points="92,84 152,68 152,100 92,94" fill="#FFF5B8" opacity="0.65" />
            ) : (
              <circle cx="82" cy="89" r="5" fill="#FFE28A" />
            )}

            {/* Sailboat - Diff 3: boat */}
            <path d="M224 176 L288 176 L276 192 L236 192 Z" fill="#7D5238" />
            <line x1="256" y1="176" x2="256" y2="122" stroke="#4A3728" strokeWidth="3" />
            <polygon points="258,128 286,170 258,170" fill="#FFFDF7" />
            {!isB ? (
              <polygon points="256,122 238,128 256,134" fill="#D94E5C" />
            ) : (
              <>
                <polygon points="256,122 238,128 256,134" fill="#2E6F95" />
                <circle cx="256" cy="184" r="4" fill="#FFE28A" />
              </>
            )}

            {/* Palm Tree - Diff 4: palm */}
            <path d="M352 224 Q346 172 342 132" fill="none" stroke="#6E4E34" strokeWidth="10" strokeLinecap="round" />
            <path d="M342 132 Q314 118 302 134" fill="none" stroke="#3F7852" strokeWidth="7" strokeLinecap="round" />
            <path d="M342 132 Q370 116 382 134" fill="none" stroke="#3F7852" strokeWidth="7" strokeLinecap="round" />
            <path d="M342 132 Q325 104 342 98" fill="none" stroke="#4C8C61" strokeWidth="7" strokeLinecap="round" />
            <circle cx="336" cy="136" r="5" fill="#543823" />
            <circle cx="348" cy="136" r="5" fill="#543823" />
            {isB && <circle cx="342" cy="142" r="5" fill="#543823" />}

            {/* Middle Wave / Fin - Diff 5: wave_fin */}
            <path d="M142 194 Q158 186 174 194 Q190 202 206 194" fill="none" stroke="#BCE0EA" strokeWidth="3" strokeLinecap="round" />
            {isB && <path d="M168 192 Q175 170 186 190 Z" fill="#284B59" />}

            {/* Beach Shells - Diff 6: shells */}
            <polygon
              points="148,246 152,237 156,246 165,248 157,253 159,262 152,256 145,262 147,253 139,248"
              fill="#D96B43"
            />
            <ellipse cx="184" cy="248" rx="9" ry="7" fill="#FFF3E0" stroke="#C5A37D" strokeWidth="1.5" />
            {isB && (
              <ellipse cx="204" cy="242" rx="8" ry="6" fill="#F2B8A2" stroke="#B86B58" strokeWidth="1.5" />
            )}
          </>
        );

      case 'night_observatory':
        return (
          <>
            {/* Deep night sky */}
            <rect width="400" height="280" fill="#17223B" />
            <path d="M0 212 Q180 175 400 218 L400 280 L0 280 Z" fill="#23374D" />

            {/* Stars & Shooting Star - Diff 1: stars */}
            <circle cx="80" cy="48" r="2.5" fill="#FFE794" />
            <circle cx="118" cy="38" r="3" fill="#FFE794" />
            <circle cx="144" cy="62" r="2" fill="#FFE794" />
            <circle cx="96" cy="76" r="2.5" fill="#FFE794" />
            {isB && (
              <>
                <line x1="78" y1="62" x2="128" y2="46" stroke="#FFE794" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="128" cy="46" r="3.5" fill="#FFFFFF" />
              </>
            )}

            {/* Planet - Diff 2: planet */}
            <circle cx="315" cy="62" r="18" fill="#E6A972" />
            {!isB ? (
              <ellipse cx="315" cy="62" rx="30" ry="7" fill="none" stroke="#F8E2B4" strokeWidth="3" transform="rotate(-18 315 62)" />
            ) : (
              <circle cx="309" cy="57" r="4" fill="#C9834D" />
            )}

            {/* Telescope - Diff 3: telescope */}
            <line x1="195" y1="176" x2="176" y2="218" stroke="#8FA3B5" strokeWidth="4" strokeLinecap="round" />
            <line x1="195" y1="176" x2="214" y2="218" stroke="#8FA3B5" strokeWidth="4" strokeLinecap="round" />
            <g transform={!isB ? 'rotate(-24 195 162)' : 'rotate(-42 195 162)'}>
              <rect x="162" y="152" width="66" height="16" rx="4" fill="#DCE6EE" stroke="#53687A" strokeWidth="2" />
              <rect x="224" y="154" width="10" height="12" rx="2" fill={!isB ? '#53687A' : '#E8A948'} />
            </g>

            {/* Pine Tree - Diff 4: pine */}
            <rect x="57" y="210" width="10" height="24" fill="#4D3B2C" />
            <polygon points="62,158 36,212 88,212" fill="#2E5B4E" />
            {!isB && <polygon points="62,158 50,182 74,182" fill="#E9F2F7" />}

            {/* Lantern - Diff 5: lantern */}
            <rect x="280" y="206" width="12" height="18" rx="3" fill={!isB ? '#FFE27A' : '#4E5D6C'} stroke="#9BA8B4" strokeWidth="2" />
            <line x1="286" y1="198" x2="286" y2="206" stroke="#9BA8B4" strokeWidth="2" />

            {/* Owl on branch - Diff 6: owl */}
            <line x1="322" y1="184" x2="386" y2="176" stroke="#5E4636" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="346" cy="166" rx="14" ry="17" fill="#8C6D53" />
            {!isB ? (
              <>
                <circle cx="341" cy="160" r="4" fill="#FFFFFF" />
                <circle cx="351" cy="160" r="4" fill="#FFFFFF" />
                <circle cx="341" cy="160" r="2" fill="#17223B" />
                <circle cx="351" cy="160" r="2" fill="#17223B" />
              </>
            ) : (
              <>
                <path d="M337 160 Q341 164 345 160" fill="none" stroke="#FFF" strokeWidth="2" />
                <path d="M347 160 Q351 164 355 160" fill="none" stroke="#FFF" strokeWidth="2" />
              </>
            )}
            <polygon points="344,164 348,164 346,169" fill="#E8A948" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 400 280"
      className="w-full h-auto rounded-2xl border border-[#E8DDCC] dark:border-[#2C3A33] select-none cursor-pointer"
      onClick={onMissClick}
      role="img"
      aria-label={`${scene.title} - اللوحة ${side === 'A' ? 'الأولى' : 'الثانية'}`}
    >
      {renderSceneContent()}

      {/* Highlighted Found Differences + Hint Pulse + Click Hotspots */}
      {scene.differences.map((diff) => {
        const found = foundIds.includes(diff.id);
        const isHinted = hintedId === diff.id && !found;
        return (
          <g
            key={diff.id}
            onClick={(e) => {
              e.stopPropagation();
              onSpotClick(diff.id);
            }}
            className="cursor-pointer"
          >
            <circle cx={diff.cx} cy={diff.cy} r={diff.radius} fill="transparent" />
            {found && (
              <circle
                cx={diff.cx}
                cy={diff.cy}
                r={diff.radius - 3}
                fill="rgba(53, 92, 74, 0.16)"
                stroke="#355C4A"
                strokeWidth="3"
              />
            )}
            {isHinted && (
              <circle
                cx={diff.cx}
                cy={diff.cy}
                r={diff.radius}
                fill="rgba(245, 158, 11, 0.16)"
                stroke="#F59E0B"
                strokeWidth="3"
                strokeDasharray="5 4"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const SpotDifferencesGame: React.FC<SpotDifferencesGameProps> = ({
  muted,
  onCompleteGame,
}) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [missCount, setMissCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintedId, setHintedId] = useState<string | null>(null);

  const activeScene = SPOT_DIFFERENCE_SCENES[sceneIdx];

  const startRound = useCallback(
    (overrideIdx?: number) => {
      if (overrideIdx !== undefined) {
        setSceneIdx(overrideIdx);
      }
      setFoundIds([]);
      setMissCount(0);
      setHintsUsed(0);
      setHintedId(null);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [muted]
  );

  const handleSpotClick = (diffId: string) => {
    if (gameState !== 'PLAYING') return;
    if (foundIds.includes(diffId)) return;

    const nextFound = [...foundIds, diffId];
    setFoundIds(nextFound);
    if (hintedId === diffId) setHintedId(null);

    if (nextFound.length === activeScene.differences.length) {
      playGameTone('win', muted);
      onCompleteGame(
        `اكتشف الاختلافات · ${activeScene.title}`,
        `وجدت جميع الاختلافات (${nextFound.length})`
      );
      setGameState('ROUND_SUMMARY');
    } else {
      playGameTone('match', muted);
    }
  };

  const handleMissClick = () => {
    if (gameState !== 'PLAYING') return;
    setMissCount((m) => m + 1);
    playGameTone('tap', muted);
  };

  const handleHint = () => {
    if (gameState !== 'PLAYING') return;
    const remaining = activeScene.differences.filter((d) => !foundIds.includes(d.id));
    if (remaining.length === 0) return;
    setHintedId(remaining[0].id);
    setHintsUsed((h) => h + 1);
    playGameTone('hint', muted);
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            الملاحظة الدقيقة والتركيز البصري · 4 مشاهد مرسومة
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            اكتشف الاختلافات الستة
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            قارن بين اللوحتين واضغط مباشرة على مكان الاختلاف في أيٍّ من اللوحتين حتى تعثر على الاختلافات الستة كاملة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SPOT_DIFFERENCE_SCENES.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSceneIdx(idx)}
              className={`p-3.5 rounded-2xl border text-right transition-colors ${
                sceneIdx === idx
                  ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] dark:border-[#8FAF9A]'
                  : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
              }`}
            >
              <p className="text-sm font-extrabold text-[#26332D] dark:text-white">{sc.title}</p>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">{sc.subtitle}</p>
            </button>
          ))}
        </div>

        <div className="flex justify-end pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ البحث عن الاختلافات</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-[#26332D] dark:text-white tabular-nums">
          <span>{activeScene.title}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">
            المكتشف: {foundIds.length} / {activeScene.differences.length}
          </span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#54635C] dark:text-[#9BB0A5]">نقرات خاطئة: {missCount}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gameState === 'PLAYING' && (
            <button
              type="button"
              onClick={handleHint}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>تلميح بصري</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#355C4A] transition-colors whitespace-nowrap"
          >
            مشهد آخر
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة</span>
          </button>
        </div>
      </div>

      {gameState === 'ROUND_SUMMARY' ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xl font-extrabold text-[#26332D] dark:text-white">
              ملاحظة فائقة التركيز!
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
              عثرْتَ على كل الاختلافات الستة في «{activeScene.title}» · تلميحات: {hintsUsed}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                const nextIdx = (sceneIdx + 1) % SPOT_DIFFERENCE_SCENES.length;
                startRound(nextIdx);
              }}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>المشهد التالي</span>
            </button>
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-white transition-colors"
            >
              إعادة المشهد
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]">اللوحة الأولى</p>
              <SceneSvg
                scene={activeScene}
                side="A"
                foundIds={foundIds}
                hintedId={hintedId}
                onSpotClick={handleSpotClick}
                onMissClick={handleMissClick}
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]">اللوحة الثانية</p>
              <SceneSvg
                scene={activeScene}
                side="B"
                foundIds={foundIds}
                hintedId={hintedId}
                onSpotClick={handleSpotClick}
                onMissClick={handleMissClick}
              />
            </div>
          </div>

          {/* Checklist of spotted differences */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2">
            {activeScene.differences.map((d) => {
              const found = foundIds.includes(d.id);
              return (
                <div
                  key={d.id}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                    found
                      ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A]/40 text-[#355C4A] dark:text-[#A5C3B0]'
                      : 'bg-[#F7F3EA]/70 dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] text-[#7D8C84]'
                  }`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${found ? 'opacity-100' : 'opacity-30'}`} />
                  <span className="truncate">{found ? d.label : 'اختلاف مخفي'}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
