# **App Name**: CandelView Pro

## Core Features:

- Finage API Proxy: Server-side API proxy for Finage to securely fetch forex data using the API key stored in environment variables, including retry logic and error handling.
- Multi-Timeframe Charts: Display three independent candlestick charts, each with its own selectable timeframe (1m, 5m, 15m, 1h, 4h, 1D), synchronized by symbol and date range.
- Interactive Canvas Chart: High-performance HTML5 canvas chart with candlestick visuals, zoom, pan, auto-scaling, crosshair, and tooltip features for detailed data exploration.
- Top Control Bar: Fixed control bar at the top with symbol selector and date range pickers to allow users to adjust the displayed data across all charts.
- Strategy Settings Accordion: Collapsible accordion section for strategy settings parameters (lookback, tolerance, min wick), designed to implement custom trading strategies later.
- Strategy Signals Accordion: Collapsible accordion section that will display trading signals when generated in the future
- Adaptive Error Display: Error conditions, especially involving data acquisition, produce an easily readable error for the end user

## Style Guidelines:

- Dark mode optimized color scheme with a primary color of electric blue (#7DF9FF) for interactive elements.
- Background color: Dark grayish-blue (#23395B), a muted backdrop that won't distract from the content. 
- Accent color: Analogous, vibrant cyan (#00FFFF) to ensure affordances pop from the muted blue theme.
- Headline font: 'Space Grotesk' sans-serif for titles, a typeface with a techy feel.
- Body font: 'Inter' sans-serif for labels and text, chosen for its neutral and modern appearance.
- Simple line icons for chart controls, accordion toggles, and refresh actions, consistent with the modern UI aesthetic.
- Responsive layout using Tailwind CSS, arranging charts in a vertical stack on mobile and a responsive grid on desktop, with rounded cards and subtle shadows.
- Smooth transitions for interactive elements (150-300ms), accordion expand/collapse, and loading states, enhancing user experience.