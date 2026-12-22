import "./controls.css";
import "./benchmark.css";
import type { ReactNode } from "react";
import ConfigProvider, { type ThemeConfig } from "antd/es/config-provider";
import enUS from "antd/es/locale/en_US";
import zhCN from "antd/es/locale/zh_CN";
import { useLocale } from "../lib/i18n";

const theme: ThemeConfig = {
  cssVar: { key: "cfe" },
  token: {
    fontFamily: "var(--font-sans)",
    fontFamilyCode: "var(--font-mono)",
    colorPrimary: "#202834",
    colorPrimaryHover: "#364456",
    colorPrimaryActive: "#111923",
    colorSuccess: "#047857",
    colorText: "#17212e",
    colorTextSecondary: "#55637a",
    colorBorder: "#d9e0e9",
    colorBorderSecondary: "#e5eaf1",
    colorFillTertiary: "#f2f4f7",
    colorFillSecondary: "#e6eaf0",
    colorBgContainer: "#ffffff",
    fontSize: 14,
    borderRadius: 6,
    borderRadiusLG: 8,
    controlHeight: 32,
    controlHeightLG: 40,
    sizeUnit: 4,
  },
  components: {
    Button: {
      fontWeight: 600,
      contentFontSizeLG: 14,
      paddingInlineLG: 16,
      defaultShadow: "none",
      primaryShadow: "none",
    },
  },
};

export default function DesignProvider({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  return (
    <ConfigProvider theme={theme} locale={locale === "zh" ? zhCN : enUS} wave={{ disabled: true }}>
      {children}
    </ConfigProvider>
  );
}
