import React from 'react';
import portraitImage from '../assets/images/Retrato urbano em tons neutros.png';
import { ArrowRight, Feather, Heart, Scissors } from 'lucide-react';

interface AtelierViewProps {
  onNavigateCatalog: () => void;
}

export const AtelierView: React.FC<AtelierViewProps> = ({ onNavigateCatalog }) => {
  return (
    <div className="max-w-6xl mx-auto px-6 py-12 space-y-16">
      <div className="max-w-3xl space-y-4">
        <span className="text-xs uppercase tracking-wider text-[#65775D] font-extrabold">
          Our Story & Style
        </span>
        <h1 className="text-4xl sm:text-5xl text-slate-900 font-black leading-tight [text-wrap:balance]">
          Thoughtful fashion made for real life.
        </h1>
        <p className="text-base text-slate-600 leading-relaxed font-medium">
          AVEART is an online fashion store bringing together contemporary styles for women and men. We believe getting dressed should feel effortless, personal and accessible. Our collections are selected to make everyday styling easier, with versatile pieces for different moments and ways of life.
        </p>
      </div>

      <div className="relative aspect-[16/9] rounded-3xl overflow-hidden shadow-xl border border-slate-200">
        <img
          src={portraitImage}
          alt="A selection of contemporary AVEART fashion"
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-5 left-5 right-5 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200 flex items-center justify-between shadow-lg gap-4">
          <div>
            <span className="text-xs uppercase font-extrabold text-[#65775D] tracking-wider">The AVEART edit</span>
            <p className="text-sm font-bold text-slate-900">Explore styles selected for everyday life</p>
          </div>
          <button
            onClick={onNavigateCatalog}
            className="bg-[#87977D] hover:bg-[#65775D] text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            Shop Collection →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#65775D] flex items-center justify-center">
            <Feather className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">01. Everyday Style</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Versatile pieces and easy-to-wear looks designed to fit naturally into your day, from relaxed moments to occasions that call for something different.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#65775D] flex items-center justify-center">
            <Scissors className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">02. Considered Selection</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            We bring together styles, colours and details that make it easier to build combinations that feel right for you.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#65775D] flex items-center justify-center">
            <Heart className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">03. Accessible Fashion</h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            We want finding your next favourite piece to feel straightforward, with accessible styles and a convenient online shopping experience.
          </p>
        </div>
      </div>

      <div className="bg-gradient-to-br from-rose-50 via-white to-amber-50 border border-rose-100 p-8 md:p-12 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-8 shadow-sm">
        <div className="space-y-3 max-w-xl">
          <div className="flex items-center gap-1.5 text-xs text-[#65775D] font-extrabold uppercase tracking-wider">
            <Heart className="w-4 h-4" />
            <span>Shop AVEART online</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">
            Your style, your way.
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Explore the collection from wherever you are. Browse the latest pieces and find styles that work for you, all through our online store.
          </p>
        </div>

        <button
          onClick={onNavigateCatalog}
          className="bg-[#87977D] hover:bg-[#65775D] text-white px-8 py-3.5 text-xs uppercase tracking-wider font-bold rounded-xl transition-all shadow-md hover:shadow-lg whitespace-nowrap self-start md:self-auto cursor-pointer"
        >
          Explore Collection <ArrowRight className="inline w-4 h-4 ml-1" />
        </button>
      </div>
    </div>
  );
};
