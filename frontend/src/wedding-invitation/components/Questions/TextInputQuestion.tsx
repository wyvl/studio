import QuestionField from "./QuestionField";
import type { QuestionBaseProps } from "./types";

interface TextInputQuestionProps extends QuestionBaseProps {
  value: string;
  onChange: (value: string) => void;
  id: string;
  type?: "text" | "email";
  pattern?: string;
}

const TextInputQuestion: React.FC<TextInputQuestionProps> = ({
  label,
  value,
  onChange,
  error,
  required,
  errorRef,
  id,
  type = "text",
  pattern
}) => (
  <QuestionField
    label={label}
    error={error}
    required={required}
    errorRef={errorRef}
    inputId={id}
    errorClassName="text-sm text-red-600 mt-2"
  >
    <input
      id={id}
      type={type}
      required={required}
      pattern={pattern}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="focus:outline-none focus:ring-2 focus:ring-stone-200 text-stone-800 w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
    />
  </QuestionField>
);

export default TextInputQuestion;
