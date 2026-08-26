import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Recycle,
  Leaf,
  Building2,
  Truck,
  TrendingDown,
  Sparkles,
  Users,
  Package,
  MapPin,
  CheckCircle2,
  BarChart3,
  Globe2,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 mesh-pattern" />
          <div className="absolute inset-0 grid-pattern opacity-40" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="animate-fade-in-up">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-forest-100 text-forest-700 text-sm font-semibold mb-6">
                  <Sparkles size={15} />
                  AI-powered circular resource matching
                </div>
                <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-stone-900 leading-[1.1] text-balance">
                  Turn surplus into <span className="text-forest-600">sustainability</span>.
                </h1>
                <p className="mt-6 text-lg text-stone-600 leading-relaxed max-w-xl">
                  EcoLoop AI connects organizations with surplus materials, equipment, and
                  byproducts to those who can use them — keeping resources in productive
                  loops and waste out of landfills.
                </p>
                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <Link to="/register">
                    <Button size="lg">
                      Join the exchange <ArrowRight size={18} />
                    </Button>
                  </Link>
                  <Link to="/#how-it-works">
                    <Button variant="outline" size="lg">See how it works</Button>
                  </Link>
                </div>
                <div className="mt-10 flex items-center gap-6">
                  <div className="flex -space-x-2">
                    {[...Array(4)].map((_, i) => (
                      <div
                        key={i}
                        className="w-9 h-9 rounded-full border-2 border-white bg-gradient-to-br from-forest-400 to-forest-600 flex items-center justify-center text-white text-xs font-bold"
                      >
                        {['JD', 'MK', 'AS', 'RP'][i]}
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-stone-500">
                    <span className="font-bold text-stone-800">1,200+</span> organizations already looping
                  </p>
                </div>
              </div>

              {/* Hero visual */}
              <div className="relative hidden lg:block animate-fade-in-up" style={{ animationDelay: '0.15s' }}>
                <div className="relative">
                  <div className="absolute -inset-10 orbit-ring animate-spin-slow opacity-70" />
                  <div className="absolute -inset-4 orbit-ring opacity-50" />
                  <div className="absolute -top-10 left-8 z-10 flex items-center gap-2 rounded-2xl bg-coral-500 px-4 py-2.5 text-sm font-bold text-white shadow-xl shadow-coral-500/25 animate-float">
                    <Leaf size={16} /> 240 kg saved
                  </div>
                  <div className="absolute -bottom-8 right-8 z-10 flex items-center gap-2 rounded-2xl bg-aqua-500 px-4 py-2.5 text-sm font-bold text-white shadow-xl shadow-aqua-500/25" style={{ animation: 'float 5s ease-in-out 1s infinite' }}>
                    <Truck size={16} /> New loop formed
                  </div>
                  <div className="relative bg-white/95 rounded-3xl shadow-2xl shadow-forest-900/10 border border-white/80 p-6 backdrop-blur-sm">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-forest-100 flex items-center justify-center">
                          <Recycle className="text-forest-600" size={18} />
                        </div>
                        <span className="font-semibold text-stone-800">Active Loops</span>
                      </div>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-aqua-700 bg-aqua-50 px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-aqua-500 animate-pulse" /> Live</span>
                    </div>
                    <div className="space-y-3">
                      {[
                        { from: 'TextileCo', to: 'GreenWeave', item: 'Cotton offcuts — 240 kg', icon: Package },
                        { from: 'Brewery 42', to: 'FarmCollective', item: 'Spent grain — 1.2 t', icon: Leaf },
                        { from: 'TechParts Ltd', to: 'RepairHub', item: 'Pallets & crates — 80 units', icon: Truck },
                      ].map((row, i) => (
                        <div
                          key={i}
                          className="group flex items-center gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100 hover:border-coral-200 hover:bg-coral-50/40 transition-all duration-300 hover:translate-x-1"
                        >
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sage-200 to-sage-300 flex items-center justify-center shrink-0">
                            <row.icon className="text-sage-700 group-hover:text-coral-600 transition-colors" size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-stone-500 truncate">
                              {row.from} <ArrowRight size={10} className="inline" /> {row.to}
                            </p>
                            <p className="text-sm font-semibold text-stone-800 truncate">{row.item}</p>
                          </div>
                          <CheckCircle2 className="text-forest-500 shrink-0" size={18} />
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 pt-5 border-t border-stone-100 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-2xl font-extrabold text-forest-600">3.4t</p>
                        <p className="text-xs text-stone-500">diverted today</p>
                      </div>
                      <div>
                        <p className="text-2xl font-extrabold text-forest-600">47</p>
                        <p className="text-xs text-stone-500">new loops</p>
                      </div>
                      <div>
                        <p className="text-2xl font-extrabold text-forest-600">98%</p>
                        <p className="text-xs text-stone-500">match rate</p>
                      </div>
                    </div>
                  </div>
                  <div className="absolute -top-4 -right-4 w-20 h-20 bg-amber-400 rounded-2xl shadow-lg flex items-center justify-center animate-float">
                    <Leaf className="text-white" size={32} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stats bar */}
        <section className="border-y border-stone-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { icon: TrendingDown, value: '840t', label: 'Waste diverted', color: 'text-forest-600', bg: 'bg-forest-50' },
                { icon: Users, value: '1,200+', label: 'Active members', color: 'text-aqua-600', bg: 'bg-aqua-50' },
                { icon: Recycle, value: '5,600', label: 'Completed loops', color: 'text-coral-600', bg: 'bg-coral-50' },
                { icon: Globe2, value: '14', label: 'Cities served', color: 'text-amber-600', bg: 'bg-amber-50' },
              ].map((s, i) => (
                <div key={i} className="group flex items-center gap-3 transition-transform hover:-translate-y-1">
                  <div className={`w-11 h-11 rounded-xl ${s.bg} flex items-center justify-center shrink-0 transition-transform group-hover:rotate-6`}>
                    <s.icon size={22} className={s.color} />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-stone-900">{s.value}</p>
                    <p className="text-sm text-stone-500">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-24 scroll-mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <p className="text-sm font-bold text-forest-600 uppercase tracking-wider mb-3">How it works</p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-stone-900 text-balance">
                Three steps to close the loop
              </h2>
              <p className="mt-4 text-stone-600">
                Whether you're offloading surplus or sourcing materials, EcoLoop AI makes the
                connection effortless.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Package, title: 'List resources', text: 'Providers post surplus materials, byproducts, or equipment with photos and specs in minutes.' },
                { icon: Sparkles, title: 'AI matches', text: 'Our matching engine pairs listings with receivers based on need, location, and compatibility.' },
                { icon: Truck, title: 'Exchange & track', text: 'Coordinate pickup or delivery, then track the impact of every completed loop.' },
              ].map((step, i) => (
                <div key={i} className="relative group">
                  <div className="rounded-2xl bg-white border border-stone-200 p-8 h-full transition-all duration-300 hover:shadow-xl hover:shadow-forest-900/5 hover:-translate-y-1">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center mb-5 shadow-lg shadow-forest-900/20">
                      <step.icon className="text-white" size={26} />
                    </div>
                    <div className="absolute top-6 right-6 text-5xl font-extrabold text-stone-100 group-hover:text-forest-100 transition-colors">
                      0{i + 1}
                    </div>
                    <h3 className="font-display font-bold text-xl text-stone-900 mb-2">{step.title}</h3>
                    <p className="text-stone-600 text-sm leading-relaxed">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* For Providers / For Receivers */}
        <section className="py-24 bg-gradient-to-b from-stone-50 to-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-8">
              <div id="for-providers" className="rounded-3xl bg-forest-700 text-white p-10 lg:p-12 scroll-mt-16 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-forest-600/40 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
                <div className="relative">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest-600/60 text-sm font-semibold mb-5">
                    <Building2 size={15} /> For Providers
                  </div>
                  <h3 className="font-display font-extrabold text-3xl mb-4">Offload surplus, cut costs</h3>
                  <p className="text-forest-100 leading-relaxed mb-6">
                    Turn materials you'd pay to dispose of into resources someone else needs.
                    Reduce waste-handling fees and meet your sustainability targets.
                  </p>
                  <ul className="space-y-3 mb-8">
                    {['Free listings for any surplus type', 'AI finds the right receiver automatically', 'Track diversion metrics for ESG reporting'].map((t) => (
                      <li key={t} className="flex items-start gap-2.5">
                        <CheckCircle2 className="text-forest-300 mt-0.5 shrink-0" size={18} />
                        <span className="text-forest-50 text-sm">{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/register">
                    <Button variant="secondary" size="lg">
                      Become a Provider <ArrowRight size={18} />
                    </Button>
                  </Link>
                </div>
              </div>

              <div id="for-receivers" className="rounded-3xl bg-sage-700 text-white p-10 lg:p-12 scroll-mt-16 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-sage-600/40 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
                <div className="relative">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage-600/60 text-sm font-semibold mb-5">
                    <Leaf size={15} /> For Receivers
                  </div>
                  <h3 className="font-display font-extrabold text-3xl mb-4">Source materials, sustainably</h3>
                  <p className="text-sage-100 leading-relaxed mb-6">
                    Find the surplus materials, equipment, or byproducts your operation needs —
                    often at lower cost and with a fraction of the carbon footprint.
                  </p>
                  <ul className="space-y-3 mb-8">
                    {['AI-matched listings based on your needs', 'Filter by location, quantity, and condition', 'Build a network of reliable suppliers'].map((t) => (
                      <li key={t} className="flex items-start gap-2.5">
                        <CheckCircle2 className="text-sage-300 mt-0.5 shrink-0" size={18} />
                        <span className="text-sage-50 text-sm">{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/register">
                    <Button variant="secondary" size="lg">
                      Become a Receiver <ArrowRight size={18} />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Impact */}
        <section id="impact" className="py-24 scroll-mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-sm font-bold text-forest-600 uppercase tracking-wider mb-3">Our impact</p>
                <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-stone-900 text-balance mb-5">
                  Measurable change, visible in every loop
                </h2>
                <p className="text-stone-600 leading-relaxed mb-8">
                  Every exchange on EcoLoop AI is tracked, measured, and reported. See exactly how
                  much waste your organization diverts and the carbon you avoid — all in real time.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { icon: TrendingDown, value: '840t', label: 'Total waste diverted' },
                    { icon: Leaf, value: '312t', label: 'CO₂ emissions avoided' },
                    { icon: MapPin, value: '14', label: 'Cities active' },
                    { icon: BarChart3, value: '92%', label: 'Loop completion rate' },
                  ].map((m, i) => (
                    <div key={i} className="rounded-2xl bg-white border border-stone-200 p-5">
                      <m.icon className="text-forest-600 mb-2" size={22} />
                      <p className="text-3xl font-extrabold text-stone-900">{m.value}</p>
                      <p className="text-sm text-stone-500">{m.label}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-forest-300/30 to-amber-300/20 rounded-3xl blur-2xl" />
                <div className="relative rounded-3xl bg-white border border-stone-200 shadow-xl p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="font-bold text-stone-800">Monthly diversion trend</h4>
                    <span className="text-xs font-semibold text-forest-600 bg-forest-50 px-2.5 py-1 rounded-full">+24% MoM</span>
                  </div>
                  <div className="flex items-end justify-between gap-3 h-48">
                    {[40, 55, 48, 70, 62, 85, 78, 95, 88, 110, 102, 130].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <div
                          className="w-full rounded-t-lg bg-gradient-to-t from-forest-600 to-forest-400 transition-all duration-500 hover:from-forest-700 hover:to-forest-500"
                          style={{ height: `${(h / 130) * 100}%` }}
                        />
                        <span className="text-[10px] text-stone-400 font-medium">
                          {['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][i]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 bg-gradient-to-br from-forest-800 to-forest-950 relative overflow-hidden">
          <div className="absolute inset-0 leaf-pattern opacity-40" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-forest-600/20 rounded-full blur-3xl" />
          <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Recycle className="text-forest-400 mx-auto mb-6 animate-float" size={48} />
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white text-balance">
              Ready to close the loop?
            </h2>
            <p className="mt-5 text-lg text-forest-100 max-w-xl mx-auto">
              Join the circular economy today. It's free to sign up and start exchanging.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/register">
                <Button size="lg" variant="secondary">
                  Create your account <ArrowRight size={18} />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="ghost" className="text-white hover:bg-white/10">
                  I already have an account
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
