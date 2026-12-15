import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "var(--colour-roles-primary)",
        "on-primary": "var(--colour-roles-on-primary)",
        "primary-container": "var(--colour-roles-primary-container)",
        "on-primary-container": "var(--colour-roles-on-primary-container)",
        secondary: "var(--colour-roles-secondary)",
        "on-secondary": "var(--colour-roles-on-secondary)",
        "secondary-container": "var(--colour-roles-secondary-container)",
        "on-secondary-container": "var(--colour-roles-on-secondary-container)",
        tertiary: "var(--colour-roles-tertiary)",
        "on-tertiary": "var(--colour-roles-on-tertiary)",
        "tertiary-container": "var(--colour-roles-tertiary-container)",
        "on-tertiary-container": "var(--colour-roles-on-tertiary-container)",
        background: "var(--colour-roles-background)",
        "on-background": "var(--colour-roles-on-background)",
        surface: "var(--colour-roles-surface)",
        "on-surface": "var(--colour-roles-on-surface)",
        "surface-variant": "var(--colour-roles-surface-variant)",
        "on-surface-variant": "var(--colour-roles-on-surface-variant)",
        text: "var(--colour-roles-text)",
        "text-muted": "var(--colour-roles-text-muted)",
        outline: "var(--colour-roles-outline)",
        "outline-variant": "var(--colour-roles-outline-variant)",
        focus: "var(--colour-roles-focus)",
        error: "var(--colour-roles-error)",
        "on-error": "var(--colour-roles-on-error)",
        "error-container": "var(--colour-roles-error-container)",
        "on-error-container": "var(--colour-roles-on-error-container)",
        success: "var(--colour-roles-success)",
        "on-success": "var(--colour-roles-on-success)",
        "success-container": "var(--colour-roles-success-container)",
        "disabled-fill": "var(--colour-roles-disabled-fill)",
        "disabled-text": "var(--colour-roles-disabled-text)",
      },
      spacing: {
        "no-spacing": "var(--spacing-no-spacing)",
        "extra-small-spacing": "var(--spacing-extra-small-spacing)",
        "small-spacing": "var(--spacing-small-spacing)",
        "medium-spacing": "var(--spacing-medium-spacing)",
        "base-spacing": "var(--spacing-base-spacing)",
        "large-spacing": "var(--spacing-large-spacing)",
        "extra-large-spacing": "var(--spacing-extra-large-spacing)",
        "very-large-spacing": "var(--spacing-very-large-spacing)",
      },
      borderRadius: {
        none: "var(--radius-none)",
        small: "var(--radius-small)",
        medium: "var(--radius-medium)",
        large: "var(--radius-large)",
        full: "var(--radius-full)",
      },
      boxShadow: {
        "level-1": "var(--elevation-level-1)",
        "level-2": "var(--elevation-level-2)",
      },
      fontFamily: {
        display: "var(--font-family-display)",
        body: "var(--font-family-body)",
      },
      keyframes: {
        "blur-rise": {
          "0%": {
            opacity: "0",
            transform: "translateY(0.55em)",
            filter: "blur(6px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
            filter: "blur(0)",
          },
        },
      },
      animation: {
        "blur-rise": "blur-rise 700ms ease-out both",
      },
      fontSize: {
        "display-large": [
          "var(--typography-display-large-fontsize)",
          {
            lineHeight: "var(--typography-display-large-lineheight)",
            letterSpacing: "var(--typography-display-large-letterspacing)",
            fontWeight: "500",
          },
        ],
        "display-medium": [
          "var(--typography-display-medium-fontsize)",
          {
            lineHeight: "var(--typography-display-medium-lineheight)",
            letterSpacing: "var(--typography-display-medium-letterspacing)",
            fontWeight: "500",
          },
        ],
        "display-small": [
          "var(--typography-display-small-fontsize)",
          {
            lineHeight: "var(--typography-display-small-lineheight)",
            letterSpacing: "var(--typography-display-small-letterspacing)",
            fontWeight: "500",
          },
        ],
        "headline-large": [
          "var(--typography-headline-large-fontsize)",
          {
            lineHeight: "var(--typography-headline-large-lineheight)",
            letterSpacing: "var(--typography-headline-large-letterspacing)",
            fontWeight: "500",
          },
        ],
        "headline-medium": [
          "var(--typography-headline-medium-fontsize)",
          {
            lineHeight: "var(--typography-headline-medium-lineheight)",
            letterSpacing: "var(--typography-headline-medium-letterspacing)",
            fontWeight: "500",
          },
        ],
        "headline-small": [
          "var(--typography-headline-small-fontsize)",
          {
            lineHeight: "var(--typography-headline-small-lineheight)",
            letterSpacing: "var(--typography-headline-small-letterspacing)",
            fontWeight: "500",
          },
        ],
        "title-large": [
          "var(--typography-title-large-fontsize)",
          {
            lineHeight: "var(--typography-title-large-lineheight)",
            letterSpacing: "var(--typography-title-large-letterspacing)",
            fontWeight: "500",
          },
        ],
        "title-medium": [
          "var(--typography-title-medium-fontsize)",
          {
            lineHeight: "var(--typography-title-medium-lineheight)",
            letterSpacing: "var(--typography-title-medium-letterspacing)",
            fontWeight: "700",
          },
        ],
        "title-small": [
          "var(--typography-title-small-fontsize)",
          {
            lineHeight: "var(--typography-title-small-lineheight)",
            letterSpacing: "var(--typography-title-small-letterspacing)",
            fontWeight: "700",
          },
        ],
        "body-large": [
          "var(--typography-body-large-fontsize)",
          {
            lineHeight: "var(--typography-body-large-lineheight)",
            letterSpacing: "var(--typography-body-large-letterspacing)",
            fontWeight: "400",
          },
        ],
        "body-medium": [
          "var(--typography-body-medium-fontsize)",
          {
            lineHeight: "var(--typography-body-medium-lineheight)",
            letterSpacing: "var(--typography-body-medium-letterspacing)",
            fontWeight: "400",
          },
        ],
        "body-small": [
          "var(--typography-body-small-fontsize)",
          {
            lineHeight: "var(--typography-body-small-lineheight)",
            letterSpacing: "var(--typography-body-small-letterspacing)",
            fontWeight: "400",
          },
        ],
        "label-large": [
          "var(--typography-label-large-fontsize)",
          {
            lineHeight: "var(--typography-label-large-lineheight)",
            letterSpacing: "var(--typography-label-large-letterspacing)",
            fontWeight: "700",
          },
        ],
        "label-medium": [
          "var(--typography-label-medium-fontsize)",
          {
            lineHeight: "var(--typography-label-medium-lineheight)",
            letterSpacing: "var(--typography-label-medium-letterspacing)",
            fontWeight: "700",
          },
        ],
        "label-small": [
          "var(--typography-label-small-fontsize)",
          {
            lineHeight: "var(--typography-label-small-lineheight)",
            letterSpacing: "var(--typography-label-small-letterspacing)",
            fontWeight: "700",
          },
        ],
        "price-large": [
          "var(--typography-price-large-fontsize)",
          {
            lineHeight: "var(--typography-price-large-lineheight)",
            letterSpacing: "var(--typography-price-large-letterspacing)",
            fontWeight: "700",
          },
        ],
        "price-small": [
          "var(--typography-price-small-fontsize)",
          {
            lineHeight: "var(--typography-price-small-lineheight)",
            letterSpacing: "var(--typography-price-small-letterspacing)",
            fontWeight: "700",
          },
        ],
      },
    },
  },
  plugins: [],
};

export default config;
