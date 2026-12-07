const graphite = {
  50: '#f5dce5', 100: '#ebdfe5', 200: '#dedede', 300: '#d0bfc8',
  400: '#bdb2b8', 500: '#ac9ca5', 600: '#71636b', 700: '#584b53',
  800: '#41343e', 850: '#302830', 900: '#241e24', 950: '#151215',
};
const families = 'zinc gray blue green emerald purple red yellow amber indigo orange sky teal cyan lime violet rose pink fuchsia slate'.split(' ');

module.exports = {
  content: ['./index.html'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Geist', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] },
      colors: {
        ...Object.fromEntries(families.map(name => [name, graphite])),
        brand: { DEFAULT: '#f4cddc', hover: '#e8bfd1' },
        white: '#ebdfe5',
      },
    },
  },
};
