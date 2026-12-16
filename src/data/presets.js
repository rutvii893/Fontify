export const CANVAS_PRESETS = [
  { id: 'ig-post', name: 'Instagram Post', width: 1080, height: 1080, ratio: '1:1' },
  { id: 'ig-story', name: 'Instagram Story', width: 1080, height: 1920, ratio: '9:16' },
  { id: 'landscape', name: 'Landscape', width: 1920, height: 1080, ratio: '16:9' },
  { id: 'poster', name: 'Minimal Poster', width: 1080, height: 1350, ratio: '4:5' },
];

export const SOLID_BACKGROUNDS = [
  '#FFFFFF',
  '#F5F1FC',
  '#30234A',
  '#8B5CF6',
  '#111827',
  '#FEF3C7',
  '#FCE7F3',
  '#DCFCE7',
  '#DBEAFE',
  '#F3F4F6',
];

export const GRADIENT_BACKGROUNDS = [
  {
    id: 'lavender-mist',
    name: 'Lavender Mist',
    colors: ['#F5F1FC', '#DDD6FE'],
    css: 'linear-gradient(135deg, #F5F1FC 0%, #DDD6FE 100%)',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    colors: ['#8B5CF6', '#30234A'],
    css: 'linear-gradient(135deg, #8B5CF6 0%, #30234A 100%)',
  },
  {
    id: 'sunset-peach',
    name: 'Sunset Peach',
    colors: ['#FDE68A', '#F9A8D4'],
    css: 'linear-gradient(135deg, #FDE68A 0%, #F9A8D4 100%)',
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    colors: ['#A5F3FC', '#818CF8'],
    css: 'linear-gradient(135deg, #A5F3FC 0%, #818CF8 100%)',
  },
  {
    id: 'midnight-plum',
    name: 'Midnight Plum',
    colors: ['#1E1B4B', '#4C1D95'],
    css: 'linear-gradient(135deg, #1E1B4B 0%, #4C1D95 100%)',
  },
  {
    id: 'mint-cream',
    name: 'Mint Cream',
    colors: ['#ECFDF5', '#A7F3D0'],
    css: 'linear-gradient(135deg, #ECFDF5 0%, #A7F3D0 100%)',
  },
];
