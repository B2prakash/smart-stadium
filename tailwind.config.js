/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#e6f0ff',
          100: '#cce0ff',
          200: '#99c2ff',
          300: '#66a3ff',
          400: '#3385ff',
          500: '#0066FF',   // core electric blue
          600: '#0052CC',   // deep blue
          700: '#003d99',
          800: '#002966',
          900: '#001433',
          950: '#000a1a',
        },
        secondary: {
          50:  '#e6fff4',
          100: '#ccffe9',
          200: '#99ffd3',
          300: '#66ffbc',
          400: '#33ffa6',
          500: '#00FF88',   // vibrant green
          600: '#00CC70',   // deep green
          700: '#009954',
          800: '#006638',
          900: '#00331c',
          950: '#001a0e',
        },
        accent: {
          50:  '#fff2e6',
          100: '#ffe5cc',
          200: '#ffcb99',
          300: '#ffb066',
          400: '#ff9633',
          500: '#FF6B00',   // energy orange
          600: '#FF5500',   // deep orange
          700: '#cc4400',
          800: '#993300',
          900: '#662200',
          950: '#331100',
        },
        neutral: {
          50:  '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',   // dark slate
          900: '#0F172A',
          950: '#020617',
        },
        success:  '#10B981',
        warning:  '#F59E0B',
        danger:   '#EF4444',
        // Semantic surface tokens for dark-first stadium UI
        surface: {
          base:    '#0D1117',
          raised:  '#161B22',
          overlay: '#1C2230',
          border:  '#2D3748',
          muted:   '#1A2035',
        },
      },

      fontFamily: {
        sans: [
          '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"',
          '"Segoe UI"', 'Roboto', 'Oxygen', 'Ubuntu', 'sans-serif',
        ],
        mono: [
          '"SF Mono"', '"Fira Code"', '"Cascadia Code"',
          'Consolas', 'monospace',
        ],
      },

      fontSize: {
        '2xs': ['0.625rem',  { lineHeight: '0.875rem' }],  // 10px
        xs:    ['0.75rem',   { lineHeight: '1rem' }],       // 12px
        sm:    ['0.875rem',  { lineHeight: '1.25rem' }],    // 14px
        base:  ['1rem',      { lineHeight: '1.5rem' }],     // 16px
        lg:    ['1.125rem',  { lineHeight: '1.75rem' }],    // 18px
        xl:    ['1.25rem',   { lineHeight: '1.75rem' }],    // 20px
        '2xl': ['1.5rem',    { lineHeight: '2rem' }],       // 24px
        '3xl': ['1.875rem',  { lineHeight: '2.25rem' }],    // 30px
        '4xl': ['2.25rem',   { lineHeight: '2.5rem' }],     // 36px
        '5xl': ['3rem',      { lineHeight: '1.1' }],        // 48px
        '6xl': ['3.75rem',   { lineHeight: '1' }],          // 60px
      },

      fontWeight: {
        normal:      '400',
        medium:      '500',
        semibold:    '600',
        bold:        '700',
        extrabold:   '800',
      },

      spacing: {
        '4.5': '1.125rem',
        '13':  '3.25rem',
        '15':  '3.75rem',
        '18':  '4.5rem',
        '22':  '5.5rem',
        '26':  '6.5rem',
        '30':  '7.5rem',
      },

      borderRadius: {
        'xs':   '0.125rem',
        'sm':   '0.25rem',
        DEFAULT:'0.375rem',
        'md':   '0.5rem',
        'lg':   '0.75rem',
        'xl':   '1rem',
        '2xl':  '1.25rem',
        '3xl':  '1.5rem',
        '4xl':  '2rem',
      },

      boxShadow: {
        'glow-primary':   '0 0 20px rgba(0, 102, 255, 0.4), 0 0 40px rgba(0, 102, 255, 0.15)',
        'glow-secondary': '0 0 20px rgba(0, 255, 136, 0.4), 0 0 40px rgba(0, 255, 136, 0.15)',
        'glow-accent':    '0 0 20px rgba(255, 107, 0, 0.4),  0 0 40px rgba(255, 107, 0, 0.15)',
        'card':           '0 4px 6px -1px rgba(0,0,0,0.4), 0 2px 4px -2px rgba(0,0,0,0.3)',
        'card-hover':     '0 20px 25px -5px rgba(0,0,0,0.5), 0 8px 10px -6px rgba(0,0,0,0.4)',
        'inset-glow':     'inset 0 1px 0 rgba(255,255,255,0.06)',
        'stat':           '0 0 0 1px rgba(0,102,255,0.2), 0 4px 16px rgba(0,102,255,0.1)',
      },

      backgroundImage: {
        'gradient-primary':   'linear-gradient(135deg, #0066FF 0%, #0052CC 100%)',
        'gradient-secondary': 'linear-gradient(135deg, #00FF88 0%, #00CC70 100%)',
        'gradient-accent':    'linear-gradient(135deg, #FF6B00 0%, #FF5500 100%)',
        'gradient-dark':      'linear-gradient(180deg, #0D1117 0%, #0F172A 100%)',
        'gradient-surface':   'linear-gradient(135deg, #161B22 0%, #1C2230 100%)',
        'gradient-hero':      'linear-gradient(135deg, #0D1117 0%, #0a1628 50%, #0D1117 100%)',
        'grid-pattern':       `url("data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h40v40H0z' fill='none'/%3E%3Cpath d='M0 0h1v40H0zm39 0h1v40h-1zM0 0v1h40V0zm0 39v1h40v-1z' fill='rgba(45,55,72,0.3)'/%3E%3C/svg%3E")`,
        'noise':              `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E")`,
      },

      keyframes: {
        // Slide transitions
        'slide-up': {
          '0%':   { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        'slide-down': {
          '0%':   { transform: 'translateY(-16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
        'slide-left': {
          '0%':   { transform: 'translateX(16px)', opacity: '0' },
          '100%': { transform: 'translateX(0)',    opacity: '1' },
        },
        'slide-right': {
          '0%':   { transform: 'translateX(-16px)', opacity: '0' },
          '100%': { transform: 'translateX(0)',     opacity: '1' },
        },
        // Fade effects
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-out': {
          '0%':   { opacity: '1' },
          '100%': { opacity: '0' },
        },
        'fade-scale': {
          '0%':   { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        // Pulse / glow animations
        'pulse-glow-blue': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(0,102,255,0.3)' },
          '50%':       { boxShadow: '0 0 24px rgba(0,102,255,0.7), 0 0 48px rgba(0,102,255,0.3)' },
        },
        'pulse-glow-green': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(0,255,136,0.3)' },
          '50%':       { boxShadow: '0 0 24px rgba(0,255,136,0.7), 0 0 48px rgba(0,255,136,0.3)' },
        },
        'pulse-glow-orange': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(255,107,0,0.3)' },
          '50%':       { boxShadow: '0 0 24px rgba(255,107,0,0.7), 0 0 48px rgba(255,107,0,0.3)' },
        },
        'dot-pulse': {
          '0%, 80%, 100%': { transform: 'scale(0)', opacity: '0.5' },
          '40%':           { transform: 'scale(1.0)', opacity: '1' },
        },
        'ping-slow': {
          '0%':    { transform: 'scale(1)',    opacity: '0.8' },
          '100%':  { transform: 'scale(2.2)', opacity: '0' },
        },
        // Skeleton loader
        'skeleton': {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        // Score / number tick
        'count-up': {
          '0%':   { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
        // Live indicator blink
        'live-blink': {
          '0%, 100%': { opacity: '1' },
          '50%':       { opacity: '0.3' },
        },
        // Progress bar fill
        'progress-fill': {
          '0%':   { width: '0%' },
          '100%': { width: 'var(--progress-width, 100%)' },
        },
        // Shimmer sweep
        'shimmer': {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        // Float bob
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':       { transform: 'translateY(-8px)' },
        },
        // Rotate (spin variant)
        'spin-slow': {
          '0%':   { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },

      animation: {
        'slide-up':           'slide-up 0.3s cubic-bezier(0.16,1,0.3,1) both',
        'slide-down':         'slide-down 0.3s cubic-bezier(0.16,1,0.3,1) both',
        'slide-left':         'slide-left 0.3s cubic-bezier(0.16,1,0.3,1) both',
        'slide-right':        'slide-right 0.3s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in':            'fade-in 0.25s ease-out both',
        'fade-out':           'fade-out 0.2s ease-in both',
        'fade-scale':         'fade-scale 0.3s cubic-bezier(0.16,1,0.3,1) both',
        'pulse-glow-blue':    'pulse-glow-blue 2s ease-in-out infinite',
        'pulse-glow-green':   'pulse-glow-green 2s ease-in-out infinite',
        'pulse-glow-orange':  'pulse-glow-orange 2s ease-in-out infinite',
        'dot-pulse':          'dot-pulse 1.4s ease-in-out infinite',
        'ping-slow':          'ping-slow 2s cubic-bezier(0,0,0.2,1) infinite',
        'skeleton':           'skeleton 1.8s ease-in-out infinite',
        'count-up':           'count-up 0.4s cubic-bezier(0.16,1,0.3,1) both',
        'live-blink':         'live-blink 1.2s ease-in-out infinite',
        'progress-fill':      'progress-fill 1s cubic-bezier(0.4,0,0.2,1) both',
        'shimmer':            'shimmer 2s ease-in-out infinite',
        'float':              'float 3s ease-in-out infinite',
        'spin-slow':          'spin-slow 8s linear infinite',
      },

      transitionTimingFunction: {
        'spring':    'cubic-bezier(0.16, 1, 0.3, 1)',
        'bounce-in': 'cubic-bezier(0.36, 0, 0.66, -0.56)',
        'snap':      'cubic-bezier(0.4, 0, 0.2, 1)',
      },

      transitionDuration: {
        '50':  '50ms',
        '150': '150ms',
        '250': '250ms',
        '400': '400ms',
        '600': '600ms',
        '800': '800ms',
      },

      backdropBlur: {
        xs: '2px',
        sm: '4px',
        DEFAULT: '8px',
        md: '12px',
        lg: '20px',
        xl: '32px',
      },

      zIndex: {
        '1':   '1',
        '2':   '2',
        '60':  '60',
        '70':  '70',
        '80':  '80',
        '90':  '90',
        '100': '100',
      },
    },
  },
  plugins: [],
}
