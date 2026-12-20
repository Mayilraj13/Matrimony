import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Compass,
  Heart,
  LockKeyhole,
  MessageCircleHeart,
  SlidersHorizontal,
  Sparkles,
  UserRound
} from 'lucide-react';

const principles = [
  {
    icon: SlidersHorizontal,
    title: 'Your preferences, your choice',
    description: 'Share only the details you want. Community and religion are optional.'
  },
  {
    icon: LockKeyhole,
    title: 'Privacy deserves care',
    description: 'Keep sensitive documents private and choose how your profile appears.'
  },
  {
    icon: MessageCircleHeart,
    title: 'A more thoughtful way to meet',
    description: 'Explore profiles and express interest when a connection feels right.'
  }
];

const steps = [
  ['01', 'Create your profile', 'Tell your story at your own pace. You can leave optional details blank.'],
  ['02', 'Choose what matters', 'Set preferences that feel right for you—without being forced into a category.'],
  ['03', 'Discover and connect', 'Explore profiles and send an interest when you would like to start a conversation.']
];

export default function Home() {
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_35%,_#ffead5_0%,_transparent_44%),linear-gradient(180deg,_#fffaf5_0%,_#fff_100%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-sm font-semibold text-brand-800">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              A more personal way to meet
            </p>
            <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight text-gray-950 sm:text-5xl lg:text-6xl">
              Find a connection that feels like <span className="text-brand-700">you.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-gray-600">
              A thoughtful space for adults seeking marriage—across cultures, faiths, languages,
              and the many things that make each of us unique.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-800 px-6 py-3.5 font-semibold text-white shadow-lg shadow-brand-900/10 transition hover:bg-brand-900 focus:outline-none focus:ring-2 focus:ring-brand-700 focus:ring-offset-2"
              >
                Start your profile <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center justify-center rounded-xl border border-orange-200 bg-white/80 px-6 py-3.5 font-semibold text-brand-900 transition hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-brand-700 focus:ring-offset-2"
              >
                See how it works
              </Link>
            </div>
            <p className="mt-4 text-sm text-gray-500">For adults 18 and over · No community required</p>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div aria-hidden="true" className="absolute -left-5 top-10 h-24 w-24 rounded-full bg-orange-200/60 blur-2xl" />
            <div aria-hidden="true" className="absolute -bottom-5 right-4 h-32 w-32 rounded-full bg-rose-200/60 blur-2xl" />
            <div className="relative rounded-[2rem] border border-white bg-white/80 p-4 shadow-2xl shadow-orange-900/10 backdrop-blur sm:p-6">
              <div className="rounded-[1.5rem] bg-gradient-to-br from-brand-800 via-brand-700 to-[#bd6849] p-7 text-white sm:p-9">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold tracking-wide">MADE FOR EVERY STORY</span>
                  <Heart className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="mt-12 max-w-sm">
                  <p className="text-sm font-medium text-orange-100">There is no one way to find your person.</p>
                  <h2 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">Your story. Your pace. Your choices.</h2>
                </div>
                <div className="mt-10 flex flex-wrap gap-2">
                  {['Share what feels right', 'Explore openly', 'Connect respectfully'].map((item) => (
                    <span key={item} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" /> {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 p-2 pt-5 sm:gap-4 sm:p-4">
                <div className="rounded-2xl bg-orange-50 p-4">
                  <Compass className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-gray-900">Explore at your pace</p>
                  <p className="mt-1 text-xs leading-5 text-gray-600">No pressure to share everything.</p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-4">
                  <UserRound className="h-5 w-5 text-rose-700" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-gray-900">Be seen as yourself</p>
                  <p className="mt-1 text-xs leading-5 text-gray-600">Your background is yours to define.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-orange-100 bg-white" aria-label="Our approach">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-3 lg:px-8">
          {principles.map(({ icon: Icon, title, description }) => (
            <article key={title} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-800">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-semibold text-gray-900">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-gray-600">{description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-700">A simple beginning</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl">Meet in a way that feels right</h2>
          <p className="mt-4 leading-7 text-gray-600">Take the next step when you are ready. You stay in control along the way.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map(([number, title, description]) => (
            <article key={number} className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
              <span className="text-sm font-bold tracking-widest text-brand-700">{number}</span>
              <h3 className="mt-4 text-xl font-semibold text-gray-900">{title}</h3>
              <p className="mt-3 leading-7 text-gray-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-[2rem] bg-[#f7eee7] p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center md:p-12">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-700">Thoughtful by design</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-gray-950">Your personal details deserve care.</h2>
            <p className="mt-4 leading-7 text-gray-700">
              Keep community and cultural details optional, decide what belongs in your profile,
              and keep sensitive documents private unless you choose otherwise.
            </p>
          </div>
          <Link to="/privacy" className="inline-flex items-center gap-2 font-semibold text-brand-800 hover:text-brand-900">
            Read about privacy <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 text-center sm:px-6 lg:px-8">
        <h2 className="text-3xl font-semibold tracking-tight text-gray-950">Ready to begin your story?</h2>
        <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-600">Create an account to start building a profile that reflects what matters to you.</p>
        <Link to="/register" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-800 px-6 py-3.5 font-semibold text-white transition hover:bg-brand-900">
          Join Saathi <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
