const TIERS = [
  {
    name: 'Starter',
    price: '$299',
    period: '/mo',
    popular: false,
    rows: [
      ['Risk API calls', '10K/mo'],
      ['AI Call minutes', '500/mo'],
      ['Agent monitors', '5 zones'],
    ],
  },
  {
    name: 'Growth',
    price: '$1,499',
    period: '/mo',
    popular: true,
    rows: [
      ['Risk API calls', '500K/mo'],
      ['AI Call minutes', '25K/mo'],
      ['Agent monitors', '100 zones'],
    ],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    popular: false,
    rows: [
      ['Risk API calls', 'Unlimited'],
      ['AI Call minutes', 'Unlimited'],
      ['Agent monitors', 'Unlimited'],
    ],
  },
];

export function Pricing(): JSX.Element {
  return (
    <section id="pricing" className="bg-iris-black py-28" aria-label="Pricing">
      <div className="mx-auto max-w-6xl px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-iris-sky">Pricing</p>
        <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight text-iris-white md:text-6xl">
          Start free. Scale when it matters.
        </h2>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`pricing-card relative rounded-2xl bg-iris-deep/60 p-8 ${
                tier.popular ? '!border-iris-electric/70' : ''
              }`}
            >
              {tier.popular && (
                <span className="absolute -top-3 left-8 rounded-full bg-iris-electric px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-white">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-xl font-medium text-iris-white">{tier.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-5xl font-semibold text-iris-white">
                  {tier.price}
                </span>
                <span className="text-slate-400">{tier.period}</span>
              </div>
              <dl className="mt-8 space-y-4 border-t border-slate-700/50 pt-6">
                {tier.rows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-[15px]">
                    <dt className="text-slate-400">{label}</dt>
                    <dd className="font-medium text-iris-white">{value}</dd>
                  </div>
                ))}
              </dl>
              <a
                href={tier.name === 'Enterprise' ? 'mailto:sales@iris.ai' : '/dashboard/signup'}
                className={`mt-8 w-full ${tier.popular ? 'btn-primary' : 'btn-ghost'} !flex`}
              >
                {tier.name === 'Enterprise' ? 'Talk to Sales' : 'Start Free Trial'}
              </a>
              {tier.name !== 'Enterprise' && (
                <p className="mt-3 text-center font-mono text-[11px] text-slate-500">
                  14-day trial · no credit card
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
