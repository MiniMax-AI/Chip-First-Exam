import type { CSSProperties } from "react";
import type { ThemeConfig } from "antd/es/config-provider";
import type { GlobalToken } from "antd/es/theme";

export const benchmarkControls = {
  navIndicatorHeight: 2,
  toolbarHeight: 28,
  toolbarRadius: 6,
  metricTabGap: 24,
  metricTabHeight: 40,
  tabRadius: 4,
  compactVendorHeight: 24,
  modelPanelWidth: 280,
  modelPanelHeight: 350,
  modelRowHeight: 30,
  vendorHeight: 27,
  navigationArrow: 11,
  buttonArrow: 12,
} as const;

export const benchmarkStyle = Object.fromEntries(
  Object.entries(benchmarkControls).map(([key, px]) => [`--cfe-${key}`, `${px}px`]),
) as CSSProperties;

// Extend the current product theme without replacing it on existing pages.
export function foundations(t: GlobalToken) {
  const color = {
    ink: t.colorText,
    muted: t.colorTextSecondary,
    quiet: "#667487",
    line: t.colorBorder,
    soft: t.colorFillTertiary,
    surface: t.colorBgContainer,
    primary: t.colorPrimary,
    accent: t.colorSuccess,
    mint: "#41e3a5",
    focus: "#285d94",
    warning: "#a45b14",
    error: "#bd394b",
  };
  const space = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16].map((n) => n * t.sizeUnit);
  const radius = { small: t.borderRadiusSM, medium: t.borderRadius, large: t.borderRadiusLG };
  const height = { small: t.controlHeightSM, medium: t.controlHeight, large: t.controlHeightLG };
  const typography = {
    display: { family: "Libre Baskerville", size: 50, line: 60, weight: 500, tracking: -0.05 },
    section: { family: "Plus Jakarta Sans", size: 24, line: 32, weight: 650, tracking: -0.03 },
    body: { family: "Plus Jakarta Sans", size: 15, line: 24, weight: 400, tracking: 0 },
    control: { family: "Plus Jakarta Sans", size: t.fontSize, line: 20, weight: 600, tracking: 0 },
    note: { family: "Plus Jakarta Sans", size: 12, line: 18, weight: 400, tracking: 0 },
    number: { family: "Plus Jakarta Sans", size: 32, line: 40, weight: 600, tracking: -0.04 },
    code: { family: "Google Sans Code", size: 13, line: 20, weight: 400, tracking: 0 },
  };
  return { color, space, radius, height, typography, benchmarkControls };
}

export type Foundations = ReturnType<typeof foundations>;

export function controlTheme({ color, space, radius, height }: Foundations): ThemeConfig {
  const ring = "0 0 0 3px rgba(40, 93, 148, .12)";
  const field = { activeBorderColor: color.focus, hoverBorderColor: color.muted };
  return {
    token: {
      colorWarning: color.warning,
      colorError: color.error,
      colorInfo: color.focus,
      colorTextPlaceholder: color.quiet,
      colorTextDisabled: "#8b94a2",
      colorBgContainerDisabled: color.soft,
      controlOutline: "rgba(40, 93, 148, .16)",
    },
    components: {
      Button: { iconGap: space[1], paddingInline: space[2], borderRadius: radius.medium },
      Tabs: {
        inkBarColor: color.primary,
        itemColor: color.muted,
        itemSelectedColor: color.primary,
        itemHoverColor: color.ink,
        horizontalItemGutter: space[5],
        horizontalMargin: "0",
      },
      Segmented: {
        trackBg: color.soft,
        trackPadding: 3,
        itemColor: color.muted,
        itemHoverColor: color.ink,
        itemSelectedBg: color.primary,
        itemSelectedColor: color.surface,
        itemHoverBg: color.line,
        borderRadius: radius.medium,
      },
      Input: { ...field, activeShadow: ring },
      Select: {
        ...field,
        activeOutlineColor: "rgba(40, 93, 148, .12)",
        optionFontSize: 13,
        optionLineHeight: "20px",
        optionPadding: "6px 10px",
        optionActiveBg: color.soft,
        controlItemBgActiveHover: "#d9f4e8",
        optionSelectedBg: "#e7f4ef",
        optionSelectedColor: color.accent,
        optionHeight: height.medium,
      },
    },
  };
}
