import { useId } from "react";
import QuestionField from "./QuestionField";
import type { Option, QuestionBaseProps } from "./types";

interface SingleSelectQuestionProps<T extends string | number | boolean> extends QuestionBaseProps {
  value: T | null;
  onChange: (value: T) => void;
  options: Option<T>[];
  name?: string;
}

const SingleSelectQuestion = <T extends string | number | boolean>({
  label,
  value,
  hint,
  onChange,
  options,
  error,
  required,
  errorRef,
  name
}: SingleSelectQuestionProps<T>) => {
  const generatedName = useId();
  const inputName = name ?? generatedName;

  return (
    <QuestionField
      label={label}
      error={error}
      hint={hint}
      required={required}
      errorRef={errorRef}
      className="space-y-2"
      errorClassName="text-sm text-red-600"
    >
      <div>
        {options.map((option, index) => (
          <label
            key={`${inputName}-${String(option.value)}`}
            className={`${index < options.length - 1 ? "mr-5 " : ""}inline-flex items-center gap-2 text-gray-700`}
          >
            <input
              type="radio"
              name={inputName}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="accent-sky-600"
            />
            <p className="text-stone-800">
              {option.label}
            </p>
          </label>
        ))}
      </div>
    </QuestionField>
  );
};

export default SingleSelectQuestion;
