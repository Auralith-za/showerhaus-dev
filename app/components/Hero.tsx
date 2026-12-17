import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { useSeasonalPromoPhase } from '~/lib/promoSchedule';

interface HeroSlide {
    id: string;
    title: string;
    subtitle: string;
    label: string;
    image: string;
    mobileImage?: string;
    url: string;
    buttonText: string;
    isGraphicBanner?: boolean;
    bannerBgClass?: string;
}

const CHRISTMAS_SLIDE: HeroSlide = {
    id: 'christmas-special-sale',
    title: 'Shower glass, marked down.',
    subtitle: 'Christmas Special / Ends 22 December — Pivot doors, shower screens and bath screens. Supply only. Now from R1 200.',
    label: 'CHRISTMAS SPECIAL / ENDS 22 DECEMBER',
    image: '/images/christmas-special-desktop-v3.webp',
    mobileImage: '/images/christmas-special-mobile-v3.webp',
    url: '/collections/christmas-specials',
    buttonText: 'SHOP THE CHRISTMAS SALE',
    isGraphicBanner: true,
    bannerBgClass: 'bg-white',
};

const FESTIVE_NOTICE_SLIDE: HeroSlide = {
    id: 'festive-notice',
    title: 'Festive Notice',
    subtitle: 'Online orders placed between 23 December and 4 January will be fulfilled on 4 January. Happy holidays!',
    label: 'FESTIVE NOTICE',
    image: '/images/festive-notice-desktop.webp',
    mobileImage: '/images/festive-notice-mobile-photo.webp',
    url: '/collections/showers',
    buttonText: 'Shop our collections',
    isGraphicBanner: true,
    bannerBgClass: 'bg-[#d5c8b9]',
};

const STANDARD_SLIDES: HeroSlide[] = [
    {
        id: 'tahuna-terrace',
        title: 'Installed Right. Built to Last.',
        subtitle: 'Custom-made shower enclosures designed to fit your space and installed properly from the start.',
        label: 'SHOWER GLASS SPECIALISTS',
        image: '/images/hero-1.png',
        url: '/pages/custom-made-showers',
        buttonText: 'MORE ABOUT CUSTOM-MADE',
    },
    {
        id: 'bespoke-shower-design',
        title: 'The Right Fit, Every Time.',
        subtitle: 'From your first measurement to the final installation, we make sure it fits, works, and lasts.',
        label: 'CUSTOM-MADE SHOWER GLASS',
        image: '/images/hero-2.png',
        url: '/contact',
        buttonText: 'GET A FREE CONSULTATION',
    },
    {
        id: 'architectural-glass',
        title: 'Over Two Decades. Thousands of Showers.',
        subtitle: "Shower Haus has been getting it right for over 20 years. Durban's trusted shower glass specialists.",
        label: 'SINCE 2004',
        image: '/images/hero-3.png',
        url: '/pages/custom-made-showers',
        buttonText: 'DISCOVER BESPOKE',
    },
];

export function Hero() {
    const phase = useSeasonalPromoPhase();
    const slides = useMemo(() => {
        if (phase === 'christmas') return [CHRISTMAS_SLIDE, ...STANDARD_SLIDES];
        if (phase === 'festive-notice') return [FESTIVE_NOTICE_SLIDE, ...STANDARD_SLIDES];
        return STANDARD_SLIDES;
    }, [phase]);

    const [currentSlide, setCurrentSlide] = useState(0);

    // Reset to the first slide whenever the active seasonal phase changes
    useEffect(() => {
        setCurrentSlide(0);
    }, [phase]);

    // Auto-advance slides every 6 seconds
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 6000);
        return () => clearInterval(timer);
    }, [slides.length]);

    const activeIndex = currentSlide < slides.length ? currentSlide : 0;
    const activeSlide = slides[activeIndex];

    return (
        <section
            className={`relative flex flex-col items-center justify-center h-[600px] md:h-[800px] w-full overflow-hidden transition-colors duration-700 !p-0 ${
                activeSlide.isGraphicBanner
                    ? `${activeSlide.bannerBgClass || 'bg-white'} border-b border-gray-100`
                    : 'bg-black'
            }`}
        >
            {/* Carousel Slides */}
            {slides.map((slide, index) => {
                const isActive = index === activeIndex;

                if (slide.isGraphicBanner) {
                    return (
                        <Link
                            key={slide.id}
                            to={slide.url}
                            aria-label={`${slide.label}: ${slide.title} — ${slide.buttonText}`}
                            style={{ textDecoration: 'none', willChange: 'opacity' }}
                            className={`absolute inset-0 z-10 flex items-center justify-center ${slide.bannerBgClass || 'bg-white'} transition-opacity duration-1000 ease-in-out cursor-pointer !no-underline hover:!no-underline ${
                                isActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                            }`}
                        >
                            {/* Desktop Banner (md and up) */}
                            <img
                                src={slide.image}
                                alt={`${slide.label} — ${slide.title}`}
                                loading={index === 0 ? 'eager' : 'lazy'}
                                fetchPriority={index === 0 ? 'high' : 'auto'}
                                className="hidden md:block w-full h-full object-contain object-center"
                            />
                            {/* Mobile Portrait Banner (below md) */}
                            {slide.id === 'festive-notice' ? (
                                <div className="flex md:hidden flex-col w-full h-full bg-[#d8cfc4]">
                                    <div className="w-full h-[275px] shrink-0 overflow-hidden">
                                        <img
                                            src={slide.mobileImage || slide.image}
                                            alt={`${slide.label} — ${slide.title}`}
                                            loading={index === 0 ? 'eager' : 'lazy'}
                                            fetchPriority={index === 0 ? 'high' : 'auto'}
                                            className="w-full h-full object-cover object-center"
                                        />
                                    </div>
                                    <div className="flex-1 flex flex-col justify-center items-start text-left px-7 pt-5 pb-12 gap-4">
                                        <h1 className="text-[32px] leading-tight font-bold tracking-tight text-[#0c4a85] !m-0">
                                            {slide.title}
                                        </h1>
                                        <p className="font-sans text-[15px] leading-relaxed text-[#0c4a85]/90 max-w-[340px] !m-0">
                                            {slide.subtitle}
                                        </p>
                                        <span className="inline-block bg-[#0c4a85] text-white font-sans text-[12px] font-semibold tracking-[0.2em] px-6 py-3.5 mt-1 shadow-sm">
                                            {slide.buttonText}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <img
                                    src={slide.mobileImage || slide.image}
                                    alt={`${slide.label} — ${slide.title}`}
                                    loading={index === 0 ? 'eager' : 'lazy'}
                                    fetchPriority={index === 0 ? 'high' : 'auto'}
                                    className="block md:hidden w-full h-full object-contain object-center px-3 pt-2 pb-10"
                                />
                            )}
                        </Link>
                    );
                }

                return (
                    <div
                        key={slide.id}
                        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                            isActive ? 'z-10 opacity-100 pointer-events-auto' : 'z-0 opacity-0 pointer-events-none'
                        }`}
                        style={{ willChange: 'opacity' }}
                    >
                        <img
                            src={slide.image}
                            alt={slide.title}
                            loading={index === 0 ? 'eager' : 'lazy'}
                            fetchPriority={index === 0 ? 'high' : 'auto'}
                            className={`w-full h-full object-cover transition-transform duration-[10000ms] ease-linear ${
                                isActive ? 'scale-105' : 'scale-100'
                            }`}
                            style={{
                                willChange: 'transform',
                                backfaceVisibility: 'hidden',
                                transform: 'translateZ(0)',
                            }}
                        />
                        {/* Modern subtle overlay */}
                        <div className="absolute inset-0 bg-black/40 mix-blend-multiply"></div>
                        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent"></div>

                        {/* Content Container (Scoped to this slide so it never overlaps graphic banners during transitions) */}
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6">
                            <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
                                <span className="uppercase tracking-[0.3em] mb-4 block text-xs font-semibold text-white/90 text-center">
                                    {slide.label}
                                </span>
                                <h1 className="text-4xl md:text-5xl lg:text-7xl xl:text-[7rem] font-bold text-white mb-6 tracking-tight leading-none drop-shadow-md">
                                    {slide.title}
                                </h1>
                                <p className="font-sans text-lg md:text-xl text-white/90 mb-10 max-w-2xl mx-auto font-light leading-relaxed transition-all duration-700 text-center translate-y-[-1rem]">
                                    {slide.subtitle}
                                </p>
                                <div className="flex justify-center w-full mt-10">
                                    <Link
                                        to={slide.url}
                                        style={{ color: '#14294f' }}
                                        className="inline-block bg-white px-12 py-5 text-[10px] tracking-[0.3em] font-bold uppercase hover:bg-primary hover:no-underline transition-all duration-500 shadow-2xl"
                                        onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                                        onMouseLeave={(e) => (e.currentTarget.style.color = '#14294f')}
                                    >
                                        {slide.buttonText}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}

            {/* Navigation Dots */}
            <div className="absolute bottom-4 md:bottom-12 left-0 right-0 z-20 flex justify-center gap-4">
                {slides.map((_, index) => {
                    const isSelected = index === activeIndex;
                    const dotColorClass = activeSlide.isGraphicBanner
                        ? isSelected
                            ? 'w-12 bg-[#0c4a85]'
                            : 'w-6 bg-[#0c4a85]/25 group-hover:bg-[#0c4a85]/50'
                        : isSelected
                          ? 'w-12 bg-white'
                          : 'w-6 bg-white/40 group-hover:bg-white/60';

                    return (
                        <button
                            key={index}
                            onClick={() => setCurrentSlide(index)}
                            className="p-2 -m-2 group cursor-pointer"
                            aria-label={`Go to slide ${index + 1}`}
                        >
                            <div className={`h-1.5 transition-all duration-500 rounded-full ${dotColorClass}`} />
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
