import { ReactNode } from "react";
import { Clock, Church, Gem, IceCreamCone, PartyPopper } from "lucide-react";
import { buildInfoOrder, InfoKey } from "../../utils/infoOrder";

export type { InfoKey };

interface InfosProps {
  hasDemoStories: boolean;
  hasDemo1Stories: boolean;
  readIds: Set<string>;
  readLoaded?: boolean;
  onSelect: (key: InfoKey) => void;
}

const RING_GRADIENT = "linear-gradient(-45deg, #63b9fb, #6ef2fb, #fbf35c, #f8b94c)";

const ICONS: Partial<Record<InfoKey, ReactNode>> = {
  timeline: <Clock size={22} />,
  ceremony: <Church size={22} />,
  vow: <Gem size={22} />,
  iceCream: <IceCreamCone size={22} />,
  reception: <PartyPopper size={22} />,
  demo: null,
  demo1: null,
};

const Infos: React.FC<InfosProps> = ({ hasDemoStories, hasDemo1Stories, readIds, readLoaded = false, onSelect }) => {
  const items = buildInfoOrder({
    hasDemoStories,
    hasDemo1Stories,
    isDemoRead: readIds.has("demo"),
    isDemo1Read: readIds.has("demo1"),
  });

  return (
    <div className="flex gap-4 overflow-x-auto px-4 pt-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {items.map((item) => {
        const isUnread = readLoaded && !readIds.has(item.key);

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className="flex flex-col items-center gap-1 shrink-0 w-16"
          >
            <span
              className="flex items-center justify-center w-14 h-14 rounded-full p-[2px]"
              style={{ background: isUnread ? RING_GRADIENT : "white" }}
            >
              <span className="flex items-center justify-center w-full h-full rounded-full bg-white p-px">
                <span
                    className="flex items-center justify-center w-full h-full rounded-full bg-cover bg-center text-white"
                    style={{ backgroundImage: `url(${item.background})` }}
                  >
                    {ICONS[item.key]}
                  </span>
              </span>
            </span>
            <span className="text-xs text-gray-600 truncate w-full text-center -mt-px">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default Infos;
