import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Instagram,
  LockKeyhole,
  Linkedin,
  Mail,
  MessageCircleHeart,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound
} from 'lucide-react';

const heroSlides = [
  {
    image: '/images/hero/img9.webp',
    alt: 'A bride in red wedding attire seated while family members assist her.',
    title: 'A family moment',
    description: 'A quiet moment during wedding preparations.'
  },
  {
    image: '/images/hero/img8.webp',
    alt: 'A bride and groom sharing a wedding ritual surrounded by family.',
    title: 'A shared tradition',
    description: 'A joyful moment together.'
  },
  {
    image: '/images/hero/img7.webp',
    alt: 'A groom adjusts the bride’s garland during a wedding ceremony.',
    objectPosition: 'center top',
    title: 'A joyful ceremony',
    description: 'Celebrating a new beginning.'
  },
  {
    image: '/images/hero/img6.webp',
    alt: 'Bride and groom seated together beneath flower garlands.',
    objectPosition: 'center top',
    title: 'A celebration together',
    description: 'A festive moment shared with loved ones.'
  },
  {
    image: '/images/hero/img5.webp',
    alt: 'A bride and groom taking part in a wedding ritual.',
    objectPosition: 'center top',
    title: 'A meaningful ritual',
    description: 'Small moments make a celebration memorable.'
  },
  {
    image: '/images/hero/img4.webp',
    alt: 'Newlyweds sharing a smiling moment.',
    objectPosition: 'center top',
    title: 'A tender moment',
    description: 'A warm beginning to a new chapter.'
  },
  {
    image: '/images/hero/img3.webp',
    alt: 'Bride and groom seated close together at their wedding.',
    title: 'Together in the moment',
    description: 'A quiet pause amid the celebrations.'
  },
  {
    image: '/images/hero/img2.webp',
    alt: 'Newlyweds posing together in an outdoor garden.',
    scale: 1.5,
    title: 'A garden celebration',
    description: 'Two people beginning their next chapter.'
  },
  {
    image: '/images/hero/img1.webp',
    alt: 'Bride and groom seated together on a decorated wedding stage.',
    scale: 1.35,
    title: 'A beautiful beginning',
    description: 'A moment to remember.'
  }
];

const stories = [
  {
    names: 'Ananya & Karthik',
    location: 'Chennai · Sample story',
    quote: '“Our families had different questions. We appreciated having the space to get to know each other first.”',
    image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=85',
    alt: 'A couple sharing a quiet moment at their wedding'
  },
  {
    names: 'Meera & Arjun',
    location: 'Bengaluru · Sample story',
    quote: '“It felt good to share the things that mattered to us, without being defined by a checklist.”',
    image: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=900&q=85',
    alt: 'A couple celebrating together outdoors'
  },
  {
    names: 'Sara & Rohan',
    location: 'Hyderabad · Sample story',
    quote: '“We took our time, asked thoughtful questions, and let our families join the conversation when we were ready.”',
    image: 'https://images.unsplash.com/photo-1507504031003-b417219a0fde?auto=format&fit=crop&w=900&q=85',
    alt: 'Newlyweds smiling together during a celebration'
  }
];

const faqs = [
  {
    question: 'Do I have to share my religion or community?',
    answer: 'No. Religion and community are optional. You can leave them blank and decide which details belong on your profile.'
  },
  {
    question: 'Can my family help me create a profile?',
    answer: 'Yes. Profiles can be created by you or by a family member on your behalf. The person represented should be involved in decisions about their information and connections.'
  },
  {
    question: 'Who can see my photos and contact details?',
    answer: 'Your privacy controls let you choose what you share. Photos and contact information should remain private unless you allow access.'
  },
  {
    question: 'Is Saathi a dating app?',
    answer: 'Saathi is designed for adults seeking marriage and meaningful long-term partnerships. The experience focuses on thoughtful profiles and mutual interest, not swiping.'
  },
  {
    question: 'Are paid membership plans available?',
    answer: 'Not in this current build. Membership information will be clearly displayed before any paid plan is offered.'
  }
];

const plans = [
  {
    name: 'Start',
    description: 'Create a profile and begin exploring at your own pace.',
    detail: 'Profile creation',
    featured: false
  },
  {
    name: 'Connect',
    description: 'A future option for members who want additional ways to connect.',
    detail: 'Coming soon',
    featured: true
  },
  {
    name: 'Family',
    description: 'A future option for families supporting a member’s search.',
    detail: 'Coming soon',
    featured: false
  }
];

export default function Home() {
  const [displayStories, setDisplayStories] = useState(stories);
  const [displayFaqs, setDisplayFaqs] = useState(faqs);
  const [announcements, setAnnouncements] = useState([]);
  const [contentError, setContentError] = useState('');
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [lookingFor, setLookingFor] = useState('');
  const [ageRange, setAgeRange] = useState('');
  const [community, setCommunity] = useState('');
  const [location, setLocation] = useState('');
  const [searchMessage, setSearchMessage] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const searchSectionRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/content/stories'),
      fetch('/api/content/faqs'),
      fetch('/api/content/announcements')
    ]).then(async ([storiesResponse, faqsResponse, announcementsResponse]) => {
      for (const response of [storiesResponse, faqsResponse, announcementsResponse]) {
        if (!response.ok) throw new Error('Published website content could not be loaded.');
      }
      const [storyData, faqData, announcementData] = await Promise.all([
        storiesResponse.json(),
        faqsResponse.json(),
        announcementsResponse.json()
      ]);
      if (!active) return;
      if (storyData.length) {
        setDisplayStories(storyData.map((story, index) => ({
          ...story,
          image: `/images/hero/img${(index % 9) + 1}.webp`,
          alt: 'Wedding celebration'
        })));
      }
      if (faqData.length) setDisplayFaqs(faqData);
      setAnnouncements(announcementData);
    }).catch((error) => {
      if (active) setContentError(error.message);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, 4000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!searchMessage || !searchSectionRef.current) return undefined;

    const dismissAfterMovingOn = () => {
      if (searchSectionRef.current?.getBoundingClientRect().top < -80) {
        setSearchMessage('');
      }
    };

    window.addEventListener('scroll', dismissAfterMovingOn, { passive: true });
    return () => window.removeEventListener('scroll', dismissAfterMovingOn);
  }, [searchMessage]);

  useEffect(() => {
    const sections = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    sections.forEach((section) => {
      section.classList.add('reveal-pending');
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    const criteria = [lookingFor, ageRange, community, location].filter(Boolean).join(' · ');
    setSearchMessage(
      criteria
        ? 'Your preferences are ready. Create a profile to explore introductions that fit.'
        : 'Choose one or more preferences, or create a profile to begin exploring.'
    );
  }

  async function submitContactMessage(event) {
    event.preventDefault();
    setContactStatus('');
    setContactSubmitting(true);
    try {
      const response = await fetch('/api/content/contact-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send your message.');
      setContactForm({ name: '', email: '', subject: '', message: '' });
      setContactStatus('Thank you. Your message has been sent to our team.');
    } catch (error) {
      setContactStatus(error.message);
    } finally {
      setContactSubmitting(false);
    }
  }

  function showSlide(index) {
    setActiveSlide((index + heroSlides.length) % heroSlides.length);
  }

  return (
    <main>
      {announcements.length > 0 && (
        <aside aria-label="Announcements" className="space-y-2 bg-[#6B1D2A] px-4 py-3 text-center text-sm text-white">
          {announcements.map((announcement) => (
            <p key={announcement.id}><strong>{announcement.title}</strong>: {announcement.body}</p>
          ))}
        </aside>
      )}
      <section id="hero" className="relative isolate overflow-hidden bg-[#FAF6F0]">
        <svg aria-hidden="true" viewBox="0 0 1600 850" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-90">
          <path d="M-160 680 C160 140 470 110 760 390 C1010 630 1300 760 1760 180" fill="none" stroke="#FAF6F0" strokeWidth="105" strokeLinecap="round" />
          <path d="M-160 720 C180 180 490 150 780 430 C1030 670 1320 800 1780 220" fill="none" stroke="#C5A059" strokeWidth="26" strokeLinecap="round" opacity=".8" />
        </svg>
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#C5A059] bg-white/80 px-4 py-2 text-sm font-semibold text-[#6B1D2A]">
              A thoughtful path to marriage
            </p>
            <h1 className="mt-6 max-w-xl font-display text-[2.6rem] leading-[1.08] tracking-tight text-[#4B111A] sm:text-6xl">
              A meaningful beginning, <span className="text-[#6B1D2A]">on your terms.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#6B1D2A] sm:text-lg sm:leading-8">
              Meet with intention. Share what matters to you, involve your family when you choose,
              and discover people who are also looking for a lasting partnership.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#partner-search" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#6B1D2A] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#4B111A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B1D2A]">
                Find ur Partner <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div aria-hidden="true" className="absolute -bottom-5 -left-5 h-32 w-32 rounded-full bg-[#FAF6F0] blur-2xl" />
            <div className="relative rounded-[1.75rem] border border-white/80 bg-white p-2.5 shadow-[0_24px_70px_rgba(107,29,42,0.14)] sm:p-3">
              <div
                className="relative h-[330px] overflow-hidden rounded-[1.25rem] bg-[#FAF6F0] sm:h-[390px]"
                role="region"
                aria-roledescription="carousel"
                aria-label="Wedding moments"
              >
                {heroSlides.map((slide, index) => (
                  <img
                    key={slide.image}
                    src={slide.image}
                    alt={index === activeSlide ? slide.alt : ''}
                    aria-hidden={index !== activeSlide}
                    style={{
                      objectPosition: slide.objectPosition || 'center',
                      transform: slide.scale ? `scale(${slide.scale})` : undefined
                    }}
                    className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 motion-reduce:transition-none ${
                      index === activeSlide ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-[#4B111A]/75 via-transparent to-[#4B111A]/10" />
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-2 text-xs font-semibold text-[#4B111A] shadow sm:left-5 sm:top-5">
                  <ShieldCheck className="h-4 w-4 text-[#6B1D2A]" aria-hidden="true" />
                  Wedding moments
                </div>
                <div className="absolute inset-x-4 bottom-4 text-white sm:inset-x-6 sm:bottom-5">
                  <p className="text-sm font-medium text-white/85">{heroSlides[activeSlide].description}</p>
                  <p className="mt-1 font-display text-3xl leading-tight sm:text-4xl">{heroSlides[activeSlide].title}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => showSlide(activeSlide - 1)} aria-label="Previous wedding photo" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35 focus-visible:outline-white">
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => showSlide(activeSlide + 1)} aria-label="Next wedding photo" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35 focus-visible:outline-white">
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>
                    <span className="rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white" aria-live="polite">
                      {activeSlide + 1} / {heroSlides.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="partner-search" ref={searchSectionRef} data-reveal className="relative z-10 mx-auto -mt-2 max-w-7xl scroll-mt-24 px-4 pb-10 sm:px-6 lg:-mt-8 lg:px-8">
        <div className="rounded-2xl border border-[#FAF6F0] bg-white p-5 shadow-[0_12px_40px_rgba(107,29,42,0.08)] sm:p-7">
          <div className="mb-5 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAF6F0] text-[#6B1D2A]">
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#4B111A] sm:text-3xl">Begin with what matters to you</h2>
              <p className="mt-1 text-sm leading-6 text-[#6B1D2A]">These are optional starting preferences, not rules for who you can meet.</p>
            </div>
          </div>
          <form onSubmit={submitSearch} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1.2fr_1fr_auto] lg:items-end">
            <label className="block text-sm font-semibold text-[#4B111A]">
              I’m looking for
              <select value={lookingFor} onChange={(event) => setLookingFor(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-[#C5A059] bg-white px-3 text-sm font-normal text-[#4B111A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#6B1D2A]">
                <option value="">Select</option>
                <option>Women</option>
                <option>Men</option>
                <option>Any gender</option>
                <option>Prefer to discuss</option>
              </select>
            </label>
            <label className="block text-sm font-semibold text-[#4B111A]">
              Age range
              <select value={ageRange} onChange={(event) => setAgeRange(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-[#C5A059] bg-white px-3 text-sm font-normal text-[#4B111A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#6B1D2A]">
                <option value="">Any age</option>
                <option>21–28</option>
                <option>25–32</option>
                <option>30–38</option>
                <option>35+</option>
              </select>
            </label>
            <label className="block text-sm font-semibold text-[#4B111A]">
              Community <span className="font-normal text-[#6B1D2A]">(optional)</span>
              <input value={community} onChange={(event) => setCommunity(event.target.value)} placeholder="Any community" className="mt-2 min-h-12 w-full rounded-xl border border-[#C5A059] bg-white px-3 text-sm font-normal text-[#4B111A] placeholder:text-[#6B1D2A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#6B1D2A]" />
            </label>
            <label className="block text-sm font-semibold text-[#4B111A]">
              Location
              <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City or region" className="mt-2 min-h-12 w-full rounded-xl border border-[#C5A059] bg-white px-3 text-sm font-normal text-[#4B111A] placeholder:text-[#6B1D2A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#6B1D2A]" />
            </label>
            <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#6B1D2A] px-5 font-semibold text-white transition hover:bg-[#4B111A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B1D2A]">
              <Search className="h-4 w-4" aria-hidden="true" /> Explore
            </button>
          </form>
          {searchMessage && <p role="status" className="mt-4 rounded-xl bg-[#FAF6F0] px-4 py-3 text-sm font-medium text-[#6B1D2A]">{searchMessage}</p>}
        </div>
      </section>

      <section id="how-it-works" data-reveal className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#6B1D2A]">A considered journey</p>
            <h2 className="mt-3 max-w-lg font-display text-4xl leading-tight text-[#4B111A] sm:text-5xl">Meet with intention, not urgency.</h2>
          </div>
          <p className="max-w-2xl text-base leading-7 text-[#6B1D2A] lg:justify-self-end">
            Marriage is a meaningful decision. Saathi makes room for you to learn about someone,
            involve the people you trust, and take each step at a pace that feels comfortable.
          </p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {[
            { icon: UserRound, title: 'Share your story', text: 'Create a profile that reflects who you are. Add only the personal and family details you choose.' },
            { icon: Search, title: 'Explore thoughtfully', text: 'Use preferences to help with discovery. Keep an open mind; filters never have to define your search.' },
            { icon: MessageCircleHeart, title: 'Connect with care', text: 'Send an interest, wait for mutual acceptance, and start a conversation when both people are ready.' }
          ].map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-2xl border border-[#FAF6F0] bg-white p-6 shadow-[0_6px_22px_rgba(107,29,42,0.04)]">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF6F0] text-[#6B1D2A]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#4B111A]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#6B1D2A]">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="safety" data-reveal className="scroll-mt-24 bg-[#FAF6F0]">
        <div className="mx-auto grid max-w-7xl gap-9 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[.95fr_1.05fr] lg:items-center lg:px-8 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-2 text-sm font-semibold text-[#6B1D2A]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Trust, with transparency
            </span>
            <h2 className="mt-5 max-w-xl font-display text-4xl leading-tight text-[#4B111A] sm:text-5xl">Privacy is part of the promise.</h2>
            <p className="mt-4 max-w-xl leading-7 text-[#6B1D2A]">
              A verified badge should explain what was checked. Your photo and contact details
              should never be treated as public by default.
            </p>
            <Link to="/privacy" className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-[#6B1D2A] underline decoration-[#C5A059] underline-offset-4 hover:text-[#4B111A]">
              Read how privacy works <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: BadgeCheck, title: 'Verification explained', text: 'When a profile is checked, members should be told what was reviewed—not left to guess what “verified” means.' },
              { icon: LockKeyhole, title: 'Details stay in your hands', text: 'Choose who can see your photos and contact details. Private documents stay private unless you grant access.' },
              { icon: UsersRound, title: 'Family, by your choice', text: 'A family member may help, while the person represented remains central to their profile and decisions.' },
              { icon: Heart, title: 'Respect is expected', text: 'Block or report concerning behavior. Take conversations at a pace that feels safe for you.' }
            ].map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl border border-white/80 bg-white/85 p-5">
                <Icon className="h-5 w-5 text-[#6B1D2A]" aria-hidden="true" />
                <h3 className="mt-3 font-bold text-[#4B111A]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#6B1D2A]">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="stories" data-reveal className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#6B1D2A]">Stories of togetherness</p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-[#4B111A] sm:text-5xl">Every beginning is different.</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-[#6B1D2A]">{displayStories === stories ? 'Illustrative sample stories. These are examples, not testimonials from actual Saathi members.' : 'Stories shared by members with their consent.'}</p>
        </div>
        {contentError && <p role="status" className="mt-4 text-sm text-red-800">{contentError}</p>}
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {displayStories.map((story) => (
            <article key={story.names} className="overflow-hidden rounded-2xl border border-[#FAF6F0] bg-white shadow-sm">
              <div className="h-52 overflow-hidden bg-[#FAF6F0]">
                <img src={story.image} alt={story.alt} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[#4B111A]">{story.names}</h3>
                  <Heart className="h-4 w-4 shrink-0 text-[#6B1D2A]" aria-hidden="true" />
                </div>
                <p className="mt-1 text-xs font-medium text-[#6B1D2A]">{story.location}</p>
                <blockquote className="mt-4 text-sm leading-6 text-[#6B1D2A]">{story.quote}</blockquote>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="membership" data-reveal className="scroll-mt-24 bg-[#FAF6F0]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#6B1D2A]">Membership</p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-[#4B111A] sm:text-5xl">Clear choices, when you’re ready.</h2>
            <p className="mt-4 leading-7 text-[#6B1D2A]">Start with a profile. Any future paid features will be explained before you’re asked to make a decision.</p>
          </div>
          <div className="mt-6 grid gap-3 sm:mt-8 sm:gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <article key={plan.name} className={`rounded-xl border p-4 sm:rounded-2xl sm:p-5 md:p-6 ${plan.featured ? 'border-[#6B1D2A] bg-[#6B1D2A] text-white shadow-lg' : 'border-[#FAF6F0] bg-white text-[#4B111A]'}`}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className={`font-display text-xl font-semibold sm:text-2xl ${plan.featured ? 'text-white' : 'text-[#4B111A]'}`}>{plan.name}</h3>
                  {plan.featured && <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">Coming soon</span>}
                </div>
                <p className={`mt-2 text-sm leading-6 sm:mt-3 sm:min-h-12 ${plan.featured ? 'text-white/85' : 'text-[#6B1D2A]'}`}>{plan.description}</p>
                <div className={`mt-3 border-t pt-3 text-sm font-semibold sm:mt-5 sm:pt-4 ${plan.featured ? 'border-white/20 text-white' : 'border-[#FAF6F0] text-[#6B1D2A]'}`}>
                  {plan.detail}
                </div>
              </article>
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-[#6B1D2A]">Paid plans and checkout are not active in this version.</p>
        </div>
      </section>

      <section id="faq" data-reveal className="mx-auto max-w-4xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#6B1D2A]">Good to know</p>
          <h2 className="mt-3 font-display text-4xl text-[#4B111A] sm:text-5xl">Questions, answered.</h2>
        </div>
        <div className="mt-8 divide-y divide-[#FAF6F0] rounded-2xl border border-[#FAF6F0] bg-white px-5 sm:px-7">
          {displayFaqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold text-[#4B111A] marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B1D2A]">
                {faq.question}
                <ChevronDown className="h-5 w-5 shrink-0 text-[#6B1D2A] transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="mt-3 max-w-3xl pr-8 text-sm leading-6 text-[#6B1D2A]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact" data-reveal className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative grid gap-8 overflow-hidden rounded-[1.75rem] bg-[#4B111A] px-6 py-10 text-white sm:px-10 sm:py-12 md:grid-cols-[1.2fr_.8fr] md:items-start">
          <div aria-hidden="true" className="saathi-ribbon absolute -right-40 -top-40 h-[420px] w-[600px] opacity-50" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">We’re here to help.</h2>
            <p className="mt-4 max-w-xl leading-7 text-white/80">Have a question about getting started or using Saathi? Send our team a message or reach us by email.</p>
            <form onSubmit={submitContactMessage} className="mt-6 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">Name<input required minLength="2" maxLength="120" value={contactForm.name} onChange={(event) => setContactForm({ ...contactForm, name: event.target.value })} className="rounded-lg border border-white/30 bg-white px-3 py-2 text-[#4B111A]" /></label>
              <label className="grid gap-1 text-sm font-medium">Email<input required type="email" maxLength="254" value={contactForm.email} onChange={(event) => setContactForm({ ...contactForm, email: event.target.value })} className="rounded-lg border border-white/30 bg-white px-3 py-2 text-[#4B111A]" /></label>
              <label className="grid gap-1 text-sm font-medium sm:col-span-2">Subject<input required minLength="2" maxLength="200" value={contactForm.subject} onChange={(event) => setContactForm({ ...contactForm, subject: event.target.value })} className="rounded-lg border border-white/30 bg-white px-3 py-2 text-[#4B111A]" /></label>
              <label className="grid gap-1 text-sm font-medium sm:col-span-2">Message<textarea required minLength="10" maxLength="4000" rows="4" value={contactForm.message} onChange={(event) => setContactForm({ ...contactForm, message: event.target.value })} className="rounded-lg border border-white/30 bg-white px-3 py-2 text-[#4B111A]" /></label>
              <button disabled={contactSubmitting} className="w-fit rounded-lg bg-[#C5A059] px-5 py-2.5 font-semibold text-[#4B111A] disabled:opacity-60">{contactSubmitting ? 'Sending…' : 'Send message'}</button>
              {contactStatus && <p role="status" className="self-center text-sm sm:col-span-2">{contactStatus}</p>}
            </form>
          </div>
          <div className="relative z-10 grid gap-3 sm:grid-cols-3 md:grid-cols-1">
            <a href="mailto:contact@saathi.com" className="flex min-h-16 items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-white transition hover:bg-white/20 focus-visible:outline-white">
              <Mail className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide text-white/70">Email</span>
                <span className="block break-all text-sm font-semibold">contact@saathi.com</span>
              </span>
            </a>
            <a href="https://www.linkedin.com/company/saathi2005/" target="_blank" rel="noopener noreferrer" className="flex min-h-16 items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-white transition hover:bg-white/20 focus-visible:outline-white">
              <Linkedin className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide text-white/70">LinkedIn</span>
                <span className="block text-sm font-semibold">Saathi</span>
              </span>
            </a>
            <a href="https://www.instagram.com/saathi2005/" target="_blank" rel="noopener noreferrer" className="flex min-h-16 items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-white transition hover:bg-white/20 focus-visible:outline-white">
              <Instagram className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wide text-white/70">Instagram</span>
                <span className="block text-sm font-semibold">@saathi2005</span>
              </span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
