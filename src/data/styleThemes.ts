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
  storyHeading: string;
  storyCopy: string;
  categoryIntro: string;
  featuredCategories: string[];
  layout: FashionStyleLayout;
  heroImage: string;
  detailImage: string;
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
    storyHeading: 'A little less noise. A lot more intention.',
    storyCopy: 'A considered edit built around shape, texture and proportion. Each piece has room to stand on its own, while still working beautifully with the rest of the wardrobe.',
    categoryIntro: 'Explore the essential building blocks of a considered wardrobe.',
    featuredCategories: ['Clean silhouettes', 'Soft tailoring', 'Quiet layers'],
    layout: 'minimal',
    heroImage: womenLinenBlazer,
    detailImage: womenCashmere,
    imagePosition: 'center 38%',
    palette: {
      background: '#F4F1EB', surface: '#FBF9F5', text: '#28251F', muted: '#777168',
      accent: '#625B50', accentText: '#FFFFFF', border: '#DED8CE',
      preview: 'linear-gradient(145deg, #FBF9F5 0%, #E3DCD1 100%)',
    },
  },
  {
    slug: 'streetwear',
    title: 'Streetwear',
    eyebrow: 'OWN YOUR SPACE',
    tagline: 'Urban attitude. Everyday impact.',
    headline: 'Make your statement.',
    description: 'Relaxed proportions, expressive layers and confident everyday pieces. Street-led style with a considered point of view.',
    storyHeading: 'The city is a canvas.',
    storyCopy: 'A confident mix of relaxed shapes, strong contrasts and everyday utility. Streetwear at AVEART is expressive without losing its sense of balance.',
    categoryIntro: 'Build a look through shape, layering and statement essentials.',
    featuredCategories: ['Relaxed fits', 'Statement layers', 'Everyday sneakers'],
    layout: 'street',
    heroImage: editorialStreetwear,
    detailImage: neutralPortrait,
    imagePosition: 'center 42%',
    palette: {
      background: '#F0EFEC', surface: '#FAF9F6', text: '#22211F', muted: '#73716B',
      accent: '#393733', accentText: '#FFFFFF', border: '#D9D6D0',
      preview: 'linear-gradient(145deg, #FAF9F6 0%, #D8D6D0 100%)',
    },
  },
  {
    slug: 'old-money',
    title: 'Old Money',
    eyebrow: 'TIMELESS BY NATURE',
    tagline: 'Classic pieces. Lasting presence.',
    headline: 'Quiet sophistication.',
    description: 'Heritage-inspired dressing, soft structure and timeless essentials in warm, understated tones.',
    storyHeading: 'An appreciation for the enduring.',
    storyCopy: 'A wardrobe shaped by timeless proportions, tactile fabrics and thoughtful restraint. The emphasis is on pieces that feel composed today and relevant for years to come.',
    categoryIntro: 'Discover classic foundations and elevated everyday layers.',
    featuredCategories: ['Classic tailoring', 'Knitwear', 'Timeless shirts'],
    layout: 'heritage',
    heroImage: menWoolOvershirt,
    detailImage: womenCashmere,
    imagePosition: 'center 35%',
    palette: {
      background: '#F0E8DB', surface: '#FAF5ED', text: '#493C2F', muted: '#817360',
      accent: '#725B43', accentText: '#FFFFFF', border: '#D9CBB8',
      preview: 'linear-gradient(145deg, #FAF5ED 0%, #DCCDB8 100%)',
    },
  },
  {
    slug: 'y2k',
    title: 'Y2K',
    eyebrow: 'A LITTLE NOSTALGIA',
    tagline: 'Playful energy. A fresh perspective.',
    headline: 'A new kind of nostalgia.',
    description: 'Playful proportions, glossy details and expressive pieces with a softer, modern take on early-2000s style.',
    storyHeading: 'A throwback with a point of view.',
    storyCopy: 'Expressive shapes, playful styling and a hint of shine meet a more considered modern wardrobe. The result is nostalgic, but never costume-like.',
    categoryIntro: 'Mix playful details with pieces that feel current.',
    featuredCategories: ['Playful shapes', 'Glossy details', 'Statement pieces'],
    layout: 'future',
    heroImage: womenSatinSkirt,
    detailImage: womenSilkDress,
    imagePosition: 'center 42%',
    palette: {
      background: '#F2EAF0', surface: '#FBF6FA', text: '#382D39', muted: '#837485',
      accent: '#987D91', accentText: '#FFFFFF', border: '#DCCED9',
      preview: 'linear-gradient(135deg, #FBF6FA 0%, #E8DCE7 58%, #D8D1DE 100%)',
    },
  },
  {
    slug: 'elegant-chic',
    title: 'Elegant Chic',
    eyebrow: 'MODERN REFINEMENT',
    tagline: 'Polished looks with personality.',
    headline: 'Elegance, made current.',
    description: 'Refined silhouettes, thoughtful details and graceful statement pieces for occasions and everyday life.',
    storyHeading: 'Polished, never predictable.',
    storyCopy: 'A refined point of view that makes space for personality. Fluid shapes, considered details and graceful statement pieces move easily between everyday and occasion dressing.',
    categoryIntro: 'Find pieces that bring polish to the everyday.',
    featuredCategories: ['Fluid dresses', 'Refined separates', 'Statement details'],
    layout: 'editorial',
    heroImage: womenSilkDress,
    detailImage: womenSatinSkirt,
    imagePosition: 'center 38%',
    palette: {
      background: '#F3EDE6', surface: '#FCF9F4', text: '#322A24', muted: '#887B6E',
      accent: '#A58C72', accentText: '#FFFFFF', border: '#DED2C4',
      preview: 'linear-gradient(145deg, #FCF9F4 0%, #E7D9C9 100%)',
    },
  },
  {
    slug: 'casual',
    title: 'Casual',
    eyebrow: 'MADE FOR EVERY DAY',
    tagline: 'Comfort that feels considered.',
    headline: 'Easy does it.',
    description: 'Comfortable favourites, relaxed layers and versatile combinations made for the rhythm of everyday life.',
    storyHeading: 'Everyday, with a little more thought.',
    storyCopy: 'Easy combinations, familiar textures and silhouettes that leave room to move. This edit is about feeling comfortable while looking naturally put together.',
    categoryIntro: 'Start with versatile pieces that work in more than one way.',
    featuredCategories: ['Everyday tops', 'Relaxed layers', 'Easy essentials'],
    layout: 'relaxed',
    heroImage: womenPoplinShirt,
    detailImage: womenCashmere,
    imagePosition: 'center 38%',
    palette: {
      background: '#F2EFE8', surface: '#FBF9F4', text: '#302E29', muted: '#77736B',
      accent: '#817969', accentText: '#FFFFFF', border: '#DDD7CC',
      preview: 'linear-gradient(145deg, #FBF9F4 0%, #E1DACE 100%)',
    },
  },
  {
    slug: 'business-casual',
    title: 'Business Casual',
    eyebrow: 'READY FOR WHAT IS NEXT',
    tagline: 'Workday structure. Everyday ease.',
    headline: 'Sharp, without the effort.',
    description: 'Smart separates, subtle structure and versatile tailoring that moves naturally between work and life.',
    storyHeading: 'A more relaxed kind of polish.',
    storyCopy: 'Structured pieces meet softer layers to create a wardrobe that adapts across the day. Clear lines and versatile combinations keep the look composed, never overly formal.',
    categoryIntro: 'Build an adaptable wardrobe around smart, versatile separates.',
    featuredCategories: ['Soft tailoring', 'Smart shirts', 'Versatile trousers'],
    layout: 'tailored',
    heroImage: womenLinenBlazer,
    detailImage: menTailoredBlazer,
    imagePosition: 'center 36%',
    palette: {
      background: '#EDF0F0', surface: '#F8F9F8', text: '#25313C', muted: '#6B7781',
      accent: '#53697B', accentText: '#FFFFFF', border: '#CFD7DA',
      preview: 'linear-gradient(145deg, #F8F9F8 0%, #D8E0E2 100%)',
    },
  },
  {
    slug: 'sporty',
    title: 'Sporty',
    eyebrow: 'MOVE YOUR WAY',
    tagline: 'Active energy. Everyday function.',
    headline: 'Built for the in-between.',
    description: 'Sport-inspired essentials, practical layers and easy silhouettes for movement, comfort and off-duty moments.',
    storyHeading: 'Made to move through the day.',
    storyCopy: 'A clean, energetic edit inspired by movement. Practical layers and comfortable shapes meet considered styling that feels as natural away from training as it does on the move.',
    categoryIntro: 'Explore practical layers and easy pieces with active energy.',
    featuredCategories: ['Active layers', 'Comfort essentials', 'Off-duty pieces'],
    layout: 'sport',
    heroImage: menHeavyweightTee,
    detailImage: editorialStreetwear,
    imagePosition: 'center 35%',
    palette: {
      background: '#EEF0EC', surface: '#F8F9F5', text: '#2B302B', muted: '#737970',
      accent: '#687660', accentText: '#FFFFFF', border: '#D3D9D0',
      preview: 'linear-gradient(145deg, #F8F9F5 0%, #DDE2D8 100%)',
    },
  },
];

export const getFashionStyle = (slug?: string) =>
  FASHION_STYLES.find((style) => style.slug === String(slug || '').toLowerCase());
