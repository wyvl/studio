import { ARROW_INK, ARROW_PATH } from "../data/scroll";

type CursorArrowProps = { size: number | string; fill: string; rotate?: number; className?: string };

// Figma `navigation`: the arrow shared by the YOU cursor (#9A69E9, 0°) and the companion pointer (#559AB3, −30°),
// with a white outline and a 0 4 4 shadow at 25%.
export default function CursorArrow({ size, fill, rotate = 0, className }: CursorArrowProps) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 36 36"
      className={className}
      style={{ display: "block", overflow: "visible", filter: ARROW_INK.shadow, transform: rotate ? `rotate(${rotate}deg)` : undefined }}
    >
      <path d={ARROW_PATH} fill={fill} stroke={ARROW_INK.outline} strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}
