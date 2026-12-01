import { UserSummary } from "../../utils/users";

interface FromUserPillSelectProps {
  options: UserSummary[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  loading?: boolean;
}

// Multi-select "who is this message from" pill list, keyed by userID.
const FromUserPillSelect: React.FC<FromUserPillSelectProps> = ({ options, value, onChange, disabled, loading }) => {
  if (loading) {
    return <p className="text-xs text-gray-400">Loading names...</p>;
  }

  if (options.length === 0) {
    return <p className="text-xs text-gray-400">No names available.</p>;
  }

  const selected = new Set(value);

  const toggleOption = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onChange(options.filter((o) => next.has(o.id)).map((o) => o.id));
  };

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isActive = selected.has(option.id);
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => toggleOption(option.id)}
            disabled={disabled}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors disabled:opacity-60 ${
              isActive
                ? "border-2 border-sky-400 text-sky-400 font-semibold"
                : "bg-white border-gray-200 text-gray-400"
            }`}
          >
            {option.name}
          </button>
        );
      })}
    </div>
  );
};

export default FromUserPillSelect;
