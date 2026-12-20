import { Link } from 'react-router-dom';
import { ArrowRight, Check, CircleHelp } from 'lucide-react';

export const publicPages = {
  '/about': {
    eyebrow: 'About Saathi',
    title: 'Matrimony with room for every story.',
    intro: 'We are building a welcoming place for adults looking for a life partner—one that respects individuality, family, culture, faith, and the freedom to decide what matters to you.',
    sections: [
      {
        title: 'Belonging without boxes',
        description: 'There is no single background or tradition that defines a meaningful relationship. Saathi is designed for people across religions, communities, languages, and cultures.',
        points: ['Religion and community details are optional.', 'You can describe your background in your own words.', 'Your choices should guide the details you share.']
      },
      {
        title: 'A more considered way to connect',
        description: 'A profile is more than a checklist. We want the experience to help people share what feels important, discover thoughtfully, and begin conversations with respect.',
        points: ['Build your profile at a comfortable pace.', 'Choose preferences that reflect what you value.', 'Send an interest when you are ready.']
      }
    ],
    note: 'Saathi is an evolving product. Features and policies may change as the service develops.'
  },
  '/how-it-works': {
    eyebrow: 'A simple beginning',
    title: 'Take each step at your own pace.',
    intro: 'Getting started is straightforward. You decide what to share, what you are looking for, and when you want to connect.',
    sections: [
      {
        title: '1. Create your account',
        description: 'Register with an email address and verify it through the link we send. The service is for adults aged 18 and over.'
      },
      {
        title: '2. Build your profile',
        description: 'Add the details that help introduce you. Religion, community, and cultural details are optional; leave anything blank that you prefer not to share.'
      },
      {
        title: '3. Explore profiles',
        description: 'Use search filters to find profiles that align with your interests. Filters are tools for discovery, not a requirement to limit who you can meet.'
      },
      {
        title: '4. Connect respectfully',
        description: 'Shortlist profiles or send an interest. Take time to learn about one another and protect your personal contact details until you feel comfortable.'
      }
    ],
    callout: { title: 'A thoughtful first step', body: 'A complete profile can help others understand you, but you are always in control of what you choose to share.', link: '/register', label: 'Create your profile' }
  },
  '/plans': {
    eyebrow: 'Membership',
    title: 'Clear choices, before any commitment.',
    intro: 'Membership and payment features are not available in this current build. There are no paid plans to purchase here yet.',
    sections: [
      {
        title: 'What to expect',
        description: 'If paid memberships are introduced, plan features, prices, renewal terms, and cancellation steps should be shown clearly before you are asked to pay.',
        points: ['No payment details are needed to browse this information.', 'We will not claim a plan is available until it is active.', 'You should be able to review terms before purchase.']
      }
    ],
    note: 'This page describes the current development build and is not an offer to sell a subscription.'
  },
  '/contact': {
    eyebrow: 'Contact',
    title: 'We want to hear what would help.',
    intro: 'Questions about getting started, accessibility, or improving the experience are welcome.',
    sections: [
      {
        title: 'Support contact',
        description: 'A support email address and contact form have not been configured for this development build. Contact details should be added here before the service is opened to the public.'
      },
      {
        title: 'A note about sensitive information',
        description: 'Do not send passwords, verification codes, identity documents, or private family details through an unverified email or message.'
      }
    ]
  },
  '/help': {
    eyebrow: 'Help and FAQs',
    title: 'A few useful answers to begin.',
    intro: 'Here are answers to common questions about profiles and the current Saathi experience.',
    faqs: [
      ['Who can register?', 'The service is intended for adults aged 18 and over. The backend checks age when a profile is submitted.'],
      ['Do I have to select a religion or community?', 'No. Religion, community, and caste are optional. You can leave them blank and decide whether to include them in your profile.'],
      ['Can I control what I share?', 'The profile includes visibility choices and optional details. Do not add contact details or sensitive information to public-facing fields.'],
      ['Are membership plans available?', 'Not in this current build. No paid plan is offered on this page.'],
      ['How do I contact support?', 'Support contact details have not been configured in this development build. They should be published before public launch.']
    ]
  },
  '/privacy': {
    eyebrow: 'Privacy',
    title: 'Your personal information deserves care.',
    intro: 'Saathi is designed to give you control over profile details and to keep sensitive documents private by default. Share only information you are comfortable including.',
    sections: [
      {
        title: 'Choose what belongs in your profile',
        description: 'Community, religion, and cultural details are optional. Do not include passwords, verification codes, exact home addresses, or private contact details in profile text.'
      },
      {
        title: 'Documents and photos',
        description: 'The current storage setup uses private buckets for profile photos and documents. Do not assume a document is visible to a particular person unless the product provides an explicit, authorized sharing flow.'
      },
      {
        title: 'A note about this build',
        description: 'This page is an overview, not a complete legal privacy notice. Before public launch, the operator must publish a reviewed policy explaining data collection, retention, deletion, user rights, and contact details.'
      }
    ]
  },
  '/terms': {
    eyebrow: 'Terms',
    title: 'A respectful community starts with all of us.',
    intro: 'Use Saathi honestly and respectfully. The service is intended only for adults aged 18 and over.',
    sections: [
      {
        title: 'Respect other members',
        description: 'Do not harass, impersonate, threaten, or misuse another person’s information. Use reporting and blocking features where available.'
      },
      {
        title: 'Protect your account',
        description: 'Keep your password and verification codes private. Be thoughtful before sharing contact details or moving a conversation off the service.'
      },
      {
        title: 'A note about this build',
        description: 'This summary is not a complete set of legal terms. Final terms, complaint handling, subscription rules, and jurisdiction details must be reviewed and published before public launch.'
      }
    ]
  }
};

function InfoCard({ section }) {
  return (
    <article className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm sm:p-7">
      <h2 className="text-xl font-semibold text-gray-950">{section.title}</h2>
      <p className="mt-3 leading-7 text-gray-600">{section.description}</p>
      {section.points && (
        <ul className="mt-5 space-y-3">
          {section.points.map((point) => (
            <li key={point} className="flex gap-3 text-sm leading-6 text-gray-700">
              <Check className="mt-1 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default function PublicInfoPage({ page }) {
  return (
    <main>
      <section className="border-b border-orange-100 bg-gradient-to-br from-orange-50 via-[#fffaf5] to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-700">{page.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-gray-950 sm:text-5xl">{page.title}</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">{page.intro}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {page.sections && (
          <div className="grid gap-5 md:grid-cols-2">
            {page.sections.map((section) => <InfoCard key={section.title} section={section} />)}
          </div>
        )}

        {page.faqs && (
          <section className="mx-auto max-w-4xl" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="mb-5 text-2xl font-semibold text-gray-950">Frequently asked questions</h2>
            <div className="divide-y divide-orange-100 rounded-2xl border border-orange-100 bg-white px-5">
              {page.faqs.map(([question, answer]) => (
                <details key={question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-gray-900 marker:hidden">
                    <span className="flex items-center gap-3"><CircleHelp className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />{question}</span>
                    <span aria-hidden="true" className="text-xl text-brand-700 group-open:rotate-45">+</span>
                  </summary>
                  <p className="ml-8 mt-3 max-w-3xl leading-7 text-gray-600">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {page.note && (
          <p className="mt-6 rounded-xl border border-orange-200 bg-orange-50/70 p-4 text-sm leading-6 text-gray-700">{page.note}</p>
        )}

        {page.callout && (
          <aside className="mt-8 flex flex-col gap-5 rounded-2xl bg-brand-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="text-xl font-semibold">{page.callout.title}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-orange-100">{page.callout.body}</p>
            </div>
            <Link to={page.callout.link} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-orange-50">
              {page.callout.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </aside>
        )}
      </div>
    </main>
  );
}
