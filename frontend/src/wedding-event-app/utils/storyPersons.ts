import { StoryPerson } from "./stories";

export const PERSON_OPTIONS: { label: string; value: StoryPerson }[] = [
  { label: "Demo", value: "demo" },
  { label: "Demo1", value: "demo1" },
  { label: "Ceremony", value: "ceremony" },
  { label: "Vow", value: "vow" },
  { label: "Ice cream", value: "iceCream" },
  { label: "Reception", value: "reception" },
];

export const personLabel = (value: StoryPerson): string =>
  PERSON_OPTIONS.find((p) => p.value === value)?.label ?? value;
