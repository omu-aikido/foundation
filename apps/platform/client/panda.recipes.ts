import { defineRecipe } from "@pandacss/dev";

// Uno の shortcut を移したもの。preset の button / card / control は site の見た目なので名前を分ける。

const transitionAll = {
  transitionProperty: "all",
  transitionTimingFunction: "default",
  transitionDuration: "fast",
} as const;

// card
const panel = defineRecipe({
  className: "panel",
  base: {
    color: "subtext",
    p: "4",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "overlay.1",
    borderRadius: "lg",
    bg: "surface.0",
    boxShadow: "sm",
  },
});

// btn と btn-primary / btn-secondary / btn-danger
const action = defineRecipe({
  className: "action",
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "medium",
    borderRadius: "md",
    px: "4",
    py: "2",
    cursor: "pointer",
    ...transitionAll,
    _disabled: { opacity: "0.5", cursor: "not-allowed" },
  },
  variants: {
    tone: {
      primary: {
        color: "white",
        bg: "blue.600",
        _hover: { bg: "blue.700" },
        _focusVisible: { outlineStyle: "none", boxShadow: "focusRing" },
      },
      secondary: {
        color: "subtext",
        bg: "surface.0",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "overlay.1",
        _hover: { bg: "overlay.0" },
      },
      danger: {
        color: "white",
        bg: "red.500",
        borderStyle: "none",
        _hover: { bg: "red.600" },
      },
    },
  },
});

// alert-error / alert-success
const alert = defineRecipe({
  className: "alert",
  base: {
    mt: "4",
    p: "3",
    borderRadius: "md",
    fontSize: "sm",
    lineHeight: "sm",
    borderWidth: "1px",
    borderStyle: "solid",
  },
  variants: {
    tone: {
      error: { bg: "red.500/10", borderColor: "red.500", color: "red.500" },
      success: { bg: "green.500/10", borderColor: "green.500", color: "green.500" },
    },
  },
});

// avatar-*
const avatar = defineRecipe({
  className: "avatar",
  base: {
    borderRadius: "full",
    objectFit: "cover",
    bg: "overlay.1",
    flexShrink: "0",
  },
  variants: {
    size: {
      sm: { w: "6", h: "6" },
      md: { w: "10", h: "10" },
      lg: { w: "14", h: "14" },
      xl: { w: "20", h: "20" },
    },
  },
  defaultVariants: { size: "md" },
});

// badge-*
const badge = defineRecipe({
  className: "badge",
  base: {
    px: "2",
    py: "0.5",
    borderRadius: "full",
    fontSize: "xs",
    lineHeight: "xs",
    fontWeight: "medium",
  },
  variants: {
    tone: {
      gray: { bg: "overlay.1", color: "subtext" },
      red: { bg: "red.500/10", color: "red.500" },
      blue: { bg: "blue.500/10", color: "blue.500" },
      green: { bg: "green.500/10", color: "green.500" },
      yellow: { bg: "yellow.400/10", color: "yellow.500" },
    },
  },
  defaultVariants: { tone: "gray" },
});

// input-base
const field = defineRecipe({
  className: "field",
  base: {
    w: "full",
    px: "3",
    py: "2",
    bg: "surface.0",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "overlay.0",
    borderRadius: "md",
    color: "text",
    ...transitionAll,
    _focus: { outlineStyle: "none", borderColor: "blue.500", boxShadow: "focusRingSoft" },
    _disabled: { opacity: "0.5", cursor: "not-allowed", bg: "overlay.1" },
  },
});

// table-base / th-base / td-base
const table = defineRecipe({
  className: "table",
  base: {
    w: "full",
    textAlign: "left",
    borderCollapse: "collapse",
    fontSize: "sm",
    lineHeight: "sm",
    color: "text",
  },
});

const cell = defineRecipe({
  className: "cell",
  base: {
    px: "4",
    py: "3",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.1",
  },
  variants: {
    head: {
      true: { fontWeight: "medium", color: "subtext", textWrap: "nowrap" },
    },
  },
});

// loading-spinner
const spinner = defineRecipe({
  className: "spinner",
  base: {
    w: "10",
    h: "10",
    mb: "4",
    borderWidth: "4px",
    borderStyle: "solid",
    borderColor: "overlay.1",
    borderTopColor: "blue.500",
    borderRadius: "full",
    animation: "spin",
  },
});

// skeleton
const skeleton = defineRecipe({
  className: "skeleton",
  base: {
    animation: "pulse",
    bg: "overlay.1",
    borderRadius: "sm",
  },
});

export const recipes = {
  panel,
  action,
  alert,
  avatar,
  badge,
  field,
  table,
  cell,
  spinner,
  skeleton,
};
