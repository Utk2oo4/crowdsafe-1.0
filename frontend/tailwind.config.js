/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                bg: '#0f1117',
                surface: '#1a1d27',
                border: '#2a2d3a',
                accent: '#00e676',
                'risk-green': '#00e676',
                'risk-yellow': '#ffeb3b',
                'risk-red': '#f44336',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
