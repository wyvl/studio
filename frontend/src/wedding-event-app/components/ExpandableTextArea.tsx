import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

interface ExpandableTextAreaProps{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const ExpandableTextArea = forwardRef<HTMLTextAreaElement, ExpandableTextAreaProps>(
  ({ value, onChange, placeholder, disabled }, ref) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useImperativeHandle(ref, () => textareaRef.current as HTMLTextAreaElement);

    useEffect(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }, [value]);

    return (
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        rows={1}
        className="w-full rounded-lg mt-1 text-base placeholder-lg focus:outline-none resize-none overflow-hidden"
      />
    );
  }
);

ExpandableTextArea.displayName = "ExpandableTextArea";

export default ExpandableTextArea;
