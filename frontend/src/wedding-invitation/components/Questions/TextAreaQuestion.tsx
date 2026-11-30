import QuestionField from "./QuestionField";
import type { QuestionBaseProps } from "./types";

interface TextAreaQuestionProps extends QuestionBaseProps {
  value: string;
  onChange: (value: string) => void;
  id: string;
  rows?: number;
}

const TextAreaQuestion: React.FC<TextAreaQuestionProps> = ({
  label,
  value,
  onChange,
  error,
  required,
  errorRef,
  id,
  rows = 4
}) => (
  <QuestionField label={label} error={error} required={required} errorRef={errorRef} inputId={id}>
    <textarea
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      rows={rows}
      className="focus:outline-none focus:ring-2 focus:ring-stone-200 text-stone-800 w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
    />
  </QuestionField>
);

export default TextAreaQuestion;
