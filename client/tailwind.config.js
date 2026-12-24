/** Briefberry Tailwind theme (Tailwind v3, Vite + React, JavaScript).
 *  Requires tokens.css to be imported in your entry file.
 *  Colors read CSS variables, so opacity modifiers work: bg-brand/20, text-primary/70 */

const c = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        background: c('background'),
        surface: {
          DEFAULT: c('surface'),
          muted: c('surface-muted'),
          dark: c('surface-dark'),
        },
        brand: {
          DEFAULT: c('brand'),
          hover: c('brand-hover'),
          active: c('brand-active'),
          strong: c('brand-strong'),
          tint: c('brand-tint'),
          soft: c('brand-soft'),
          100: c('brand-100'),
          200: c('brand-200'),
          300: c('brand-300'),
        },
        accent: {
          DEFAULT: c('accent'),
          hover: c('accent-hover'),
        },
        ink: {
          DEFAULT: c('ink'),
          hover: c('ink-hover'),
        },
      },
      textColor: {
        primary: c('text-primary'),
        heading: c('text-heading'),
        secondary: c('text-secondary'),
        muted: c('text-muted'),
        'on-brand': c('text-on-brand'),
        'on-accent': c('text-on-accent'),
        'on-dark': c('text-on-dark'),
        'on-dark-muted': c('text-on-dark-muted'),
      },
      borderColor: {
        DEFAULT: c('border-default'), // plain `border` uses the brand border color
        default: c('border-default'),
        strong: c('border-strong'),
        'on-dark': 'rgb(var(--color-border-on-dark) / 0.12)',
      },
      fontFamily: {
        heading: 'var(--font-heading)',
        body: 'var(--font-body)',
      },
      fontSize: {
        // [size, { lineHeight, letterSpacing, fontWeight }]
        display: ['4rem', { lineHeight: '1.05', letterSpacing: '-0.035em', fontWeight: '600' }], // 64px hero h1
        'display-dark': ['3.375rem', { lineHeight: '1.05', letterSpacing: '-0.035em', fontWeight: '600' }], // 54px CTA band
        h2: ['3rem', { lineHeight: '1.08', letterSpacing: '-0.03em', fontWeight: '600' }], // 48px
        h3: ['1.375rem', { letterSpacing: '-0.02em', fontWeight: '600' }], // 22px feature title
        lead: ['1.1875rem', { lineHeight: '1.6' }], // 19px hero sub-copy
        'body-lg': ['1.125rem', { lineHeight: '1.6' }], // 18px
        body: ['1rem', { lineHeight: '1.6' }], // 16px
        ui: ['0.9375rem', { fontWeight: '500' }], // 15px nav links, buttons
        caption: ['0.875rem', { lineHeight: '1.5' }], // 14px
        eyebrow: ['0.8125rem', { letterSpacing: '0.14em', fontWeight: '600' }], // 13px, uppercase
        badge: ['0.6875rem', { fontWeight: '600' }], // 11px
      },
      borderRadius: {
        tile: 'var(--radius-tile)', // 10px
        control: 'var(--radius-control)', // 12px
        button: 'var(--radius-button)', // 14px
        field: 'var(--radius-field)', // 16px
        card: 'var(--radius-card)', // 20px
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        field: 'var(--shadow-field)',
        card: 'var(--shadow-card)',
      },
      backgroundImage: {
        hero: 'var(--gradient-hero)',
        'hero-glow': 'var(--gradient-hero-glow)',
        'hero-backdrop': 'var(--gradient-hero-glow), var(--gradient-hero)',
        'nav-glass': 'var(--gradient-nav-glass)',
        'headline-halo': 'var(--gradient-headline-halo)',
        'cta-glow': 'var(--gradient-cta-glow)',
      },
      height: {
        'hero-fade': 'var(--hero-gradient-height)',
      },
      backdropBlur: {
        nav: 'var(--blur-nav)',
      },
      maxWidth: {
        container: 'var(--container-max)',
      },
      spacing: {
        gutter: 'var(--container-pad)', // 32px
      },
    },
  },
  plugins: [],
};
