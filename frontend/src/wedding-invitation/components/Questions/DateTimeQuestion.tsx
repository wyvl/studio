import QuestionField from "./QuestionField";
import type { QuestionBaseProps } from "./types";

interface DateTimeQuestionProps extends QuestionBaseProps {
  value: string;
  onChange: (value: string) => void;
  id: string;
}

const DateTimeQuestion: React.FC<DateTimeQuestionProps> = ({
  label,
  value,
  hint,
  onChange,
  error,
  required,
  errorRef,
  id
}) => (
  <QuestionField  hint={hint} label={label} error={error} required={required} errorRef={errorRef} inputId={id}>
    <input
      id={id}
      type="datetime-local"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="focus:outline-none focus:ring-2 focus:ring-stone-200 text-stone-800 ios-datetime-input w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
    />
  </QuestionField>
);

export default DateTimeQuestion;
