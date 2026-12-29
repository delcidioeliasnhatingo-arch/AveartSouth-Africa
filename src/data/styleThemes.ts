export type FashionStyleLayout =
  | 'minimal'
  | 'street'
  | 'heritage'
  | 'future'
  | 'editorial'
  | 'relaxed'
  | 'tailored'
  | 'sport';

export interface FashionStyleTheme {
  slug: string;
  title: string;
  eyebrow: string;
  tagline: string;
  headline: string;
  description: string;
  layout: FashionStyleLayout;
  palette: {
    background: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    accentText: string;
    border: string;
    preview: string;
  };
}

export const FASHION_STYLES: FashionStyleTheme[] = [
  {
    slug: 'minimalist',
    title: 'Minimalist',
    eyebrow: 'LESS, BUT BETTER',
    tagline: 'Quiet essentials. Clear expression.',
    headline: 'Effortless by design.',
    description: 'A considered edit of clean silhouettes, versatile essentials and calm neutral tones.',
    layout: 'minimal',
    palette: { background: '#F0ECE5', surface: '#FAF8F4', text: '#282520', muted: '#777166', accent: '#2D2A25', accentText: '#FFFFFF', border: '#D9D1C5', preview: 'linear-gradient(145deg, #F5F1E9 0%, #D9D0C2 100%)' },
  },
  {
    slug: 'streetwear',
    title: 'Streetwear',
    eyebrow: 'OWN YOUR SPACE',
    tagline: 'Urban attitude. Everyday impact.',
    headline: 'Make your statement.',
    description: 'Oversized proportions, confident layers and street-led pieces made to stand out.',
    layout: 'street',
    palette: { background: '#111111', surface: '#1D1D1D', text: '#F7F7F4', muted: '#B2B2AE', accent: '#E6FF3F', accentText: '#111111', border: '#3A3A3A', preview: 'linear-gradient(145deg, #171717 0%, #424242 100%)' },
  },
  {
    slug: 'old-money',
    title: 'Old Money',
    eyebrow: 'TIMELESS BY NATURE',
    tagline: 'Classic pieces. Lasting presence.',
    headline: 'Quiet sophistication.',
    description: 'Refined classics, thoughtful proportions and a palette inspired by timeless dressing.',
    layout: 'heritage',
    palette: { background: '#E7DECD', surface: '#F4EFE5', text: '#45392B', muted: '#81745F', accent: '#66533B', accentText: '#FFFFFF', border: '#CFC2AE', preview: 'linear-gradient(145deg, #E9E0D0 0%, #BDAE96 100%)' },
  },
  {
    slug: 'y2k',
    title: 'Y2K',
    eyebrow: 'FUTURE FEELS FAMILIAR',
    tagline: 'Playful energy. Unfiltered style.',
    headline: 'A new kind of nostalgia.',
    description: 'Expressive pieces, glossy details and playful styling with a futuristic edge.',
    layout: 'future',
    palette: { background: '#EAE6F4', surface: '#F8F5FF', text: '#29223D', muted: '#766B91', accent: '#7658C8', accentText: '#FFFFFF', border: '#CEC3E8', preview: 'linear-gradient(135deg, #D9D0F1 0%, #F3E6F4 55%, #C8D9EE 100%)' },
  },
  {
    slug: 'elegant-chic',
    title: 'Elegant Chic',
    eyebrow: 'MODERN REFINEMENT',
    tagline: 'Polished looks with personality.',
    headline: 'Elegance, made current.',
    description: 'Elegant silhouettes, considered details and polished pieces for memorable occasions and everyday life.',
    layout: 'editorial',
    palette: { background: '#171615', surface: '#24211F', text: '#F6F0E7', muted: '#BDB2A3', accent: '#D7BE98', accentText: '#211D19', border: '#51473D', preview: 'linear-gradient(145deg, #171615 0%, #5B4B3C 100%)' },
  },
  {
    slug: 'casual',
    title: 'Casual',
    eyebrow: 'MADE FOR EVERY DAY',
    tagline: 'Comfort that feels considered.',
    headline: 'Easy does it.',
    description: 'Relaxed everyday favourites, practical layers and effortless combinations.',
    layout: 'relaxed',
    palette: { background: '#F4F4F0', surface: '#FFFFFF', text: '#242923', muted: '#737A70', accent: '#536C58', accentText: '#FFFFFF', border: '#DDE1D8', preview: 'linear-gradient(145deg, #F5F5EF 0%, #D9E0D5 100%)' },
  },
  {
    slug: 'business-casual',
    title: 'Business Casual',
    eyebrow: 'READY FOR WHAT IS NEXT',
    tagline: 'Workday structure. Everyday ease.',
    headline: 'Sharp, without the effort.',
    description: 'Smart separates, versatile tailoring and clean pieces that move between work and life.',
    layout: 'tailored',
    palette: { background: '#E9EDF1', surface: '#F8FAFB', text: '#1E2A37', muted: '#657281', accent: '#263F5B', accentText: '#FFFFFF', border: '#C9D2DB', preview: 'linear-gradient(145deg, #E5EBF2 0%, #AABBCB 100%)' },
  },
  {
    slug: 'sporty',
    title: 'Sporty',
    eyebrow: 'MOVE YOUR WAY',
    tagline: 'Active energy. Everyday function.',
    headline: 'Built for the in-between.',
    description: 'Sport-inspired essentials and functional shapes for movement, comfort and off-duty style.',
    layout: 'sport',
    palette: { background: '#171B19', surface: '#222825', text: '#F5F7F2', muted: '#A7B0A8', accent: '#B7F36B', accentText: '#172015', border: '#39433C', preview: 'linear-gradient(145deg, #171B19 0%, #46554B 100%)' },
  },
];

export const getFashionStyle = (slug?: string) =>
  FASHION_STYLES.find((style) => style.slug === String(slug || '').toLowerCase());
