import editorialStreetwear from '../assets/images/Editorial streetwear com duplas e sombras diagonais.png';
import neutralPortrait from '../assets/images/Retrato urbano em tons neutros.png';
import womenLinenBlazer from '../assets/images/fashion_women_linen_blazer_1792263530901.jpg';
import womenSilkDress from '../assets/images/fashion_women_silk_midi_dress_1792263530827.jpg';
import womenPoplinShirt from '../assets/images/fashion_women_poplin_shirt_1792264035212.jpg';
import womenSatinSkirt from '../assets/images/fashion_women_satin_skirt_1792264076928.jpg';
import womenCashmere from '../assets/images/fashion_women_cashmere_cardigan_1792264035828.jpg';
import menTailoredBlazer from '../assets/images/fashion_men_tailored_blazer_1792264035958.jpg';
import menHeavyweightTee from '../assets/images/fashion_men_heavyweight_tee_1792263547026.jpg';
import menWoolOvershirt from '../assets/images/fashion_men_wool_overshirt_1792263531608.jpg';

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
  heroImage: string;
  imagePosition: string;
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
    description: 'Clean silhouettes, thoughtful proportions and versatile essentials. A calm wardrobe where every piece earns its place.',
    layout: 'minimal',
    heroImage: womenLinenBlazer,
    imagePosition: 'center 38%',
    palette: {
      background: '#F1EEE8', surface: '#FAF8F4', text: '#28251F', muted: '#777168',
      accent: '#28251F', accentText: '#F8F5EF', border: '#DCD5CA',
      preview: 'linear-gradient(145deg, #F7F4EE 0%, #D9D0C3 100%)',
    },
  },
  {
    slug: 'streetwear',
    title: 'Streetwear',
    eyebrow: 'OWN YOUR SPACE',
    tagline: 'Urban attitude. Everyday impact.',
    headline: 'Make your statement.',
    description: 'Relaxed proportions, expressive layers and confident everyday pieces. Street-led style with a considered point of view.',
    layout: 'street',
    heroImage: editorialStreetwear,
    imagePosition: 'center 42%',
    palette: {
      background: '#111111', surface: '#1D1D1D', text: '#F5F2EC', muted: '#AAA69F',
      accent: '#E8E1D6', accentText: '#111111', border: '#3B3936',
      preview: 'linear-gradient(145deg, #111111 0%, #49443E 100%)',
    },
  },
  {
    slug: 'old-money',
    title: 'Old Money',
    eyebrow: 'TIMELESS BY NATURE',
    tagline: 'Classic pieces. Lasting presence.',
    headline: 'Quiet sophistication.',
    description: 'Heritage-inspired dressing, soft structure and timeless essentials in warm, understated tones.',
    layout: 'heritage',
    heroImage: menWoolOvershirt,
    imagePosition: 'center 35%',
    palette: {
      background: '#E9E0D1', surface: '#F5F0E7', text: '#493C2F', muted: '#817360',
      accent: '#6A5741', accentText: '#FFFFFF', border: '#D0C2AD',
      preview: 'linear-gradient(145deg, #EEE6D8 0%, #BBAA90 100%)',
    },
  },
  {
    slug: 'y2k',
    title: 'Y2K',
    eyebrow: 'A LITTLE NOSTALGIA',
    tagline: 'Playful energy. A fresh perspective.',
    headline: 'A new kind of nostalgia.',
    description: 'Playful proportions, glossy details and expressive pieces with a softer, modern take on early-2000s style.',
    layout: 'future',
    heroImage: womenSatinSkirt,
    imagePosition: 'center 42%',
    palette: {
      background: '#EAE4EA', surface: '#F8F3F7', text: '#372C38', muted: '#837485',
      accent: '#987D91', accentText: '#FFFFFF', border: '#D4C6D1',
      preview: 'linear-gradient(135deg, #D7CAD8 0%, #F0E8E9 58%, #C9C0CC 100%)',
    },
  },
  {
    slug: 'elegant-chic',
    title: 'Elegant Chic',
    eyebrow: 'MODERN REFINEMENT',
    tagline: 'Polished looks with personality.',
    headline: 'Elegance, made current.',
    description: 'Refined silhouettes, thoughtful details and graceful statement pieces for occasions and everyday life.',
    layout: 'editorial',
    heroImage: womenSilkDress,
    imagePosition: 'center 38%',
    palette: {
      background: '#171514', surface: '#24201D', text: '#F5EFE6', muted: '#B9AD9D',
      accent: '#CEB99B', accentText: '#211B16', border: '#51473D',
      preview: 'linear-gradient(145deg, #171514 0%, #625141 100%)',
    },
  },
  {
    slug: 'casual',
    title: 'Casual',
    eyebrow: 'MADE FOR EVERY DAY',
    tagline: 'Comfort that feels considered.',
    headline: 'Easy does it.',
    description: 'Comfortable favourites, relaxed layers and versatile combinations made for the rhythm of everyday life.',
    layout: 'relaxed',
    heroImage: womenPoplinShirt,
    imagePosition: 'center 38%',
    palette: {
      background: '#F2F0EB', surface: '#FBFAF7', text: '#302E29', muted: '#77736B',
      accent: '#797065', accentText: '#FFFFFF', border: '#DDD8CF',
      preview: 'linear-gradient(145deg, #F6F4EF 0%, #D8D1C7 100%)',
    },
  },
  {
    slug: 'business-casual',
    title: 'Business Casual',
    eyebrow: 'READY FOR WHAT IS NEXT',
    tagline: 'Workday structure. Everyday ease.',
    headline: 'Sharp, without the effort.',
    description: 'Smart separates, subtle structure and versatile tailoring that moves naturally between work and life.',
    layout: 'tailored',
    heroImage: menTailoredBlazer,
    imagePosition: 'center 36%',
    palette: {
      background: '#E9ECEE', surface: '#F7F8F8', text: '#25313C', muted: '#6B7781',
      accent: '#354B5E', accentText: '#FFFFFF', border: '#CBD3D8',
      preview: 'linear-gradient(145deg, #EDF0F1 0%, #ADBCC6 100%)',
    },
  },
  {
    slug: 'sporty',
    title: 'Sporty',
    eyebrow: 'MOVE YOUR WAY',
    tagline: 'Active energy. Everyday function.',
    headline: 'Built for the in-between.',
    description: 'Sport-inspired essentials, practical layers and easy silhouettes for movement, comfort and off-duty moments.',
    layout: 'sport',
    heroImage: menHeavyweightTee,
    imagePosition: 'center 35%',
    palette: {
      background: '#191B1C', surface: '#252829', text: '#F4F2EC', muted: '#A9ACAA',
      accent: '#D3CEC3', accentText: '#191B1C', border: '#45494A',
      preview: 'linear-gradient(145deg, #191B1C 0%, #505456 100%)',
    },
  },
];

export const getFashionStyle = (slug?: string) =>
  FASHION_STYLES.find((style) => style.slug === String(slug || '').toLowerCase());
