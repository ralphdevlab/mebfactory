import { useEffect, useState } from 'react'
import Placeholder from './Placeholder'
import { LinkButton } from './Button'

const SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1920&q=80',
    kicker: 'The collegiate edit',
    headline: 'Rep your school in style',
    body: 'Boutique pieces in your team colors. Made for game day, worn every day.',
    cta: 'Shop by school',
    to: '/#collections',
  },
  {
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1920&q=80',
    kicker: 'Just landed',
    headline: 'New arrivals every Friday',
    body: 'Fresh fits for the season, in limited runs.',
    cta: 'Shop new in',
    to: '/shop?new=true',
  },
  {
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1920&q=80',
    kicker: 'Limited time',
    headline: 'The sale edit',
    body: 'Favorites at their best prices, while sizes last.',
    cta: 'Shop the sale',
    to: '/shop?sale=true',
  },
]

const SLIDE_MS = 6000

// Full-bleed hero with a crossfade. Pauses while hovered or focused so
// shoppers can read it, and doesn't auto-advance for reduced-motion users.
export default function HeroSlider() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), SLIDE_MS)
    return () => clearInterval(id)
  }, [paused])

  const slide = SLIDES[index]

  return (
    <section
      className="relative h-[72vh] min-h-[480px] w-full overflow-hidden bg-charcoal md:h-[78vh] md:max-h-[820px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured"
    >
      {SLIDES.map((s, i) => (
        <img
          key={s.image}
          src={s.image}
          alt=""
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            i === index ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}

      {/* Scrim so white text stays readable on any photo. */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent md:bg-gradient-to-r md:from-black/60 md:via-black/25" />

      <div className="container-page relative flex h-full items-end pb-14 md:items-center md:pb-0">
        <div key={index} className="max-w-xl animate-fade-up text-white" aria-live="polite">
          <p className="label text-white/80">{slide.kicker}</p>
          <h1 className="mt-3 text-[44px] leading-[1.02] md:text-[72px]">{slide.headline}</h1>
          <p className="mt-4 max-w-md text-[16px] text-white/85 md:text-[17px]">{slide.body}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <LinkButton to={slide.to} size="lg" variant="light">
              {slide.cta}
            </LinkButton>
            <LinkButton to="/shop" size="lg" variant="outline-light">
              Shop all
            </LinkButton>
          </div>
        </div>
      </div>

      <div className="absolute bottom-5 right-5 flex items-center gap-2 md:bottom-8 md:right-8">
        {SLIDES.map((s, i) => (
          <button
            key={s.headline}
            type="button"
            aria-label={`Show slide ${i + 1}: ${s.headline}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="flex h-6 items-center"
          >
            <span className={`block h-[3px] rounded-full bg-white transition-all ${i === index ? 'w-8' : 'w-4 opacity-50'}`} />
          </button>
        ))}
      </div>

      <Placeholder />
    </section>
  )
}
