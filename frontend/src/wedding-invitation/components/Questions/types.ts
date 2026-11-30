import type { RefObject } from "react";

export type GuestType = "adult" | "teen" | "child" | "infant";

export interface GuestInput {
  name: string;
  type: GuestType;
  dietaryRequirement: string;
}

export interface QuestionBaseProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  errorRef?: RefObject<HTMLParagraphElement | null>;
}

export interface Option<T extends string | number | boolean> {
  label: string;
  value: T;
}
