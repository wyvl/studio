import SingleSelectQuestion from "./SingleSelectQuestion";
import type { QuestionBaseProps } from "./types";

interface BooleanQuestionProps extends QuestionBaseProps {
  value: boolean;
  onChange: (value: boolean) => void;
  name?: string;
  trueLabel?: string;
  falseLabel?: string;
}

const BooleanQuestion: React.FC<BooleanQuestionProps> = ({
  label,
  value,
  onChange,
  hint,
  error,
  required,
  errorRef,
  name,
  trueLabel = "Yes",
  falseLabel = "No"
}) => (
  <SingleSelectQuestion
    label={label}
    value={value}
    hint={hint}
    onChange={onChange}
    options={[
      { label: trueLabel, value: true },
      { label: falseLabel, value: false }
    ]}
    error={error}
    required={required}
    errorRef={errorRef}
    name={name}
  />
);

export default BooleanQuestion;
