import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const MARKET_DATA = [
    { crop: 'wheat', price: '₹2,125', change: 'up', percent: '+1.2%' },
    { crop: 'rice', price: '₹3,500', change: 'down', percent: '-0.5%' },
    { crop: 'cotton', price: '₹6,800', change: 'up', percent: '+2.1%' },
    { crop: 'maize', price: '₹1,850', change: 'stable', percent: '0.0%' },
    { crop: 'mustard', price: '₹5,200', change: 'up', percent: '+1.8%' },
    { crop: 'sugarcane', price: '₹315', change: 'down', percent: '-0.2%' },
    { crop: 'potato', price: '₹850', change: 'up', percent: '+3.5%' },
    { crop: 'onion', price: '₹1,200', change: 'down', percent: '-1.5%' },
];

export const MarketTicker = () => {
    const { t } = useLanguage();

    // Duplicate data for seamless infinite scroll
    const items = [...MARKET_DATA, ...MARKET_DATA];

    return (
        <div className="w-full bg-slate-900 text-white overflow-hidden py-2 border-b border-white/10 relative z-20">
            <div className="flex animate-marquee whitespace-nowrap">
                {items.map((item, index) => (
                    <div key={index} className="flex items-center mx-6 gap-2">
                        <span className="font-bold text-sm text-slate-300 uppercase tracking-wider">
                            {t(item.crop) || item.crop}
                        </span>
                        <span className="font-mono font-bold text-white">
                            {item.price}
                        </span>
                        <span className={`flex items-center text-xs font-bold px-1.5 py-0.5 rounded ${item.change === 'up' ? 'bg-green-500/20 text-green-400' :
                                item.change === 'down' ? 'bg-red-500/20 text-red-400' :
                                    'bg-gray-500/20 text-gray-400'
                            }`}>
                            {item.change === 'up' && <TrendingUp className="w-3 h-3 mr-1" />}
                            {item.change === 'down' && <TrendingDown className="w-3 h-3 mr-1" />}
                            {item.change === 'stable' && <Minus className="w-3 h-3 mr-1" />}
                            {item.percent}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};
