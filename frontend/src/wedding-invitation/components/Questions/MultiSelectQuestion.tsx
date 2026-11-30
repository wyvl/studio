import QuestionField from "./QuestionField";
import type { Option, QuestionBaseProps } from "./types";

interface MultiSelectQuestionProps extends QuestionBaseProps {
  value: string[];
  onChange: (value: string[]) => void;
  options: Option<string>[];
}

const MultiSelectQuestion: React.FC<MultiSelectQuestionProps> = ({
  label,
  value,
  onChange,
  options,
  error,
  required,
  errorRef
}) => (
  <QuestionField
    label={label}
    error={error}
    required={required}
    errorRef={errorRef}
    className="space-y-3"
    errorClassName="text-sm text-red-600"
  >
    <div className="space-y-3">
      {options.map((option) => (
        <label key={option.value} className="flex items-start gap-3 text-gray-700">
          <input
            type="checkbox"
            checked={value.includes(option.value)}
            onChange={(event) => {
              const nextValue = event.target.checked
                ? [...value, option.value]
                : value.filter((selectedValue) => selectedValue !== option.value);
              onChange(nextValue);
            }}
            className="mt-1"
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  </QuestionField>
);

export default MultiSelectQuestion;
