import React from "react";
import { Player } from "../types";
import { playSound } from "../utils/audio";

interface PlayerCardProps {
  player: Player;
  isActiveCoach: boolean;
  onSelectCoach?: (playerId: string) => void;
  size?: "sm" | "md" | "lg";
  isRevealing?: boolean;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  isActiveCoach,
  onSelectCoach,
  size = "md",
  isRevealing = false,
}) => {
  // Determine gradient color scheme according to player tier/OVR
  const getCardTheme = () => {
    if (player.ovr >= 107) {
      // Ultimate Golden God
      return {
        bg: "bg-gradient-to-br from-yellow-600 via-amber-400 to-yellow-800",
        border: "border-[#00FFCC] shadow-[0_0_20px_rgba(0,255,204,0.3)]",
        text: "text-white",
        statsLabel: "text-[#00FFCC]/75",
        pill: "bg-black/30 text-[#00FFCC] border border-[#00FFCC]/20",
      };
    } else if (player.ovr >= 105) {
      // Platinum Legend / Neon Pink combo
      return {
        bg: "bg-gradient-to-br from-[#1E2330] via-slate-800 to-[#0A0E17]",
        border: "border-[#FF0055] shadow-[0_0_15px_rgba(255,0,85,0.25)]",
        text: "text-white",
        statsLabel: "text-[#FF0055]/75",
        pill: "bg-black/30 text-[#FF0055] border border-[#FF0055]/20",
      };
    } else {
      // Cyber Indigo / Neon Teal
      return {
        bg: "bg-gradient-to-br from-[#1E2330] to-[#0A0E17]",
        border: "border-white/10 shadow-[0_0_12px_rgba(255,255,255,0.05)] hover:border-[#00FFCC]/40",
        text: "text-zinc-100",
        statsLabel: "text-[#00FFCC]/60",
        pill: "bg-[#00FFCC]/10 text-[#00FFCC]",
      };
    }
  };

  const theme = getCardTheme();

  const handleCardClick = () => {
    if (onSelectCoach && !isActiveCoach) {
      playSound("click");
      onSelectCoach(player.id);
    }
  };

  if (size === "sm") {
    return (
      <div 
        id={`player-card-sm-${player.id}`}
        onClick={handleCardClick}
        className={`relative flex items-center gap-3 p-2 rounded-lg border cursor-pointer hover:scale-[1.02] transition-all ${
          isActiveCoach 
            ? "border-[#00FFCC]/80 bg-[#00FFCC]/10 shadow-[0_0_12px_rgba(0,255,204,0.25)]" 
            : "border-zinc-850 bg-zinc-900/40"
        }`}
      >
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-700 flex items-center justify-center text-xl shadow-inner overflow-hidden">
          {player.photoUrl ? (
            <img src={player.photoUrl} alt={player.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            player.avatar
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-100 font-bold text-sm truncate">{player.name}</span>
            <span className="text-[10px] font-semibold text-[#00FFCC]">OVR {player.ovr}</span>
          </div>
          <p className="text-[10px] text-zinc-400 truncate">{player.position} • {player.nationality}</p>
        </div>
        {isActiveCoach && (
          <span className="absolute -top-1.5 -right-1.5 bg-[#00FFCC] text-black text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-tighter shadow-md">
            COACH
          </span>
        )}
      </div>
    );
  }

  // Large/Medium full layout card
  return (
    <div
      id={`player-card-${player.id}`}
      onClick={handleCardClick}
      className={`relative rounded-xl border p-4.5 aspect-[3/4.2] flex flex-col justify-between transition-all duration-300 ${
        isRevealing ? "animate-[pulse_1s_ease-in-out_infinite]" : "hover:-translate-y-2 hover:shadow-xl"
      } ${theme.bg} ${theme.border} ${onSelectCoach && !isActiveCoach ? "cursor-pointer" : "cursor-default"}`}
    >
      {/* Glow highlight for Active coach */}
      {isActiveCoach && (
        <div className="absolute inset-0 rounded-xl border-2 border-[#0000] ring-2 ring-[#00FFCC] animate-pulse pointer-events-none" />
      )}

      {/* Card Header: Position and Rating */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <span className={`text-4xl font-extrabold tracking-tighter leading-none ${theme.text}`}>
            {player.ovr}
          </span>
          <span className={`text-xs font-bold uppercase tracking-wider ${theme.text} opacity-80`}>
            {player.position}
          </span>
          <span className="mt-1 text-base">{player.nationality === "France" ? "🇫🇷" : player.nationality === "England" ? "🏴󠁧󠁢󠁥󠁮󠁧󠁿" : player.nationality === "Norway" ? "🇳🇴" : player.nationality === "Brazil" ? "🇧🇷" : player.nationality === "Argentina" ? "🇦🇷" : player.nationality === "Portugal" ? "🇵🇹" : player.nationality === "Spain" ? "🇪🇸" : "🌍"}</span>
        </div>
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${theme.pill} uppercase`}>
          {player.club}
        </span>
      </div>

      {/* Card Center: Player Avatar */}
      <div className="flex justify-center my-2 relative">
        <div className="w-24 h-24 rounded-full bg-black/20 flex items-center justify-center text-6xl shadow-inner relative z-10 overflow-hidden animate-[fadeIn_0.5s_ease-out]">
          {player.photoUrl ? (
            <img src={player.photoUrl} alt={player.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            player.avatar
          )}
        </div>
        {/* Decorative backdrop glow */}
        <div className="absolute w-20 h-20 bg-white/10 filter blur-xl rounded-full" />
      </div>

      {/* Card Footer: Player Name & Slogan */}
      <div className="text-center z-10">
        <h3 className={`text-lg font-black tracking-tight leading-tight ${theme.text}`}>
          {player.name}
        </h3>
        <p className={`text-[10px] font-medium mt-1 leading-normal italic opacity-95 ${theme.text}`}>
          "{player.slogan}"
        </p>
      </div>

      {/* Stats Board (FIFA style attributes) */}
      <div className="grid grid-cols-6 gap-0.5 pt-2 border-t border-black/10 mt-2 text-center text-[10px]">
        <div>
          <div className="font-bold text-xs">{player.stats.PAC}</div>
          <div className={`font-semibold text-[8px] uppercase ${theme.statsLabel}`}>PAC</div>
        </div>
        <div>
          <div className="font-bold text-xs">{player.stats.DRI}</div>
          <div className={`font-semibold text-[8px] uppercase ${theme.statsLabel}`}>DRI</div>
        </div>
        <div>
          <div className="font-bold text-xs">{player.stats.SHO}</div>
          <div className={`font-semibold text-[8px] uppercase ${theme.statsLabel}`}>SHO</div>
        </div>
        <div>
          <div className="font-bold text-xs">{player.stats.DEF}</div>
          <div className={`font-semibold text-[8px] uppercase ${theme.statsLabel}`}>DEF</div>
        </div>
        <div>
          <div className="font-bold text-xs">{player.stats.PAS}</div>
          <div className={`font-semibold text-[8px] uppercase ${theme.statsLabel}`}>PAS</div>
        </div>
        <div>
          <div className="font-bold text-xs">{player.stats.PHY}</div>
          <div className={`font-semibold text-[8px] uppercase ${theme.statsLabel}`}>PHY</div>
        </div>
      </div>

      {/* Badge Tags over active Coach */}
      {isActiveCoach && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#00FFCC] text-black font-black text-[10px] tracking-wide px-3 py-0.5 rounded-full uppercase shadow-lg shadow-black/80">
          Active Coach
        </div>
      )}
    </div>
  );
};
