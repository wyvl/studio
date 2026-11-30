import type { PropsWithChildren } from "react";
import type { QuestionBaseProps } from "./types";

type QuestionFieldProps = PropsWithChildren<
  QuestionBaseProps & {
    inputId?: string;
    className?: string;
    errorClassName?: string;
  }
>;

const QuestionField: React.FC<QuestionFieldProps> = ({
  label,
  hint, 
  error,
  required,
  errorRef,
  inputId,
  className = "space-y-2",
  errorClassName = "text-sm text-red-600",
  children
}) => (
  <div className={className}>
    <label htmlFor={inputId} className="block text-stone-600 font-medium mb-2">
      {label}
      {required ? <span className="sr-only"> required</span> : null}
    </label>
    {hint && (
      <p className="text-sm text-stone-500 mb-2 -mt-2">{hint}</p>
    )}
    {children}
    {error ? (
      <p ref={errorRef} tabIndex={-1} className={errorClassName}>
        {error}
      </p>
    ) : null}
  </div>
);

export default QuestionField;
