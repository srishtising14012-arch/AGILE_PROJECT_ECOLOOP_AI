import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Recycle,
  Leaf,
  Building2,
  Truck,
  Sparkles,
  Package,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';

export default function LandingPage() {
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      setCursor({ x, y });
    };

    window.addEventListener('pointermove', handleMove);
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  const heroTransformX = cursor.x * 18;
  const heroTransformY = cursor.y * 18;

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      <Navbar />

      <main className="flex-1">
        <section className="hero-shell relative overflow-hidden bg-white">
          <div className="absolute inset-0 mesh-pattern" />
          <div className="absolute inset-0 grid-pattern opacity-40" />
          <div className="orb h-72 w-72 bg-[#88BDF2]/20 left-10 top-10" />
          <div className="orb h-80 w-80 bg-[#88BDF2]/15 right-10 top-24" />
          <div className="orb h-96 w-96 bg-[#88BDF2]/10 left-1/2 bottom-0 -translate-x-1/2" />

          <div className="relative w-full px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="animate-fade-in-up" style={{ transform: `translate(${heroTransformX * 0.45}px, ${heroTransformY * 0.45}px)` }}>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#88BDF2]/50 bg-[#F0F7FD] text-[#1E4E8C] text-sm font-semibold mb-6 shadow-sm">
                  <Sparkles size={15} className="text-[#2D72C4]" />
                  AI-powered circular resource matching
                </div>

                <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-tight text-stone-900">
                  <span className="kinetic-word">Turn</span>{' '}
                  <span className="kinetic-word">surplus</span>{' '}
                  <span className="kinetic-word">into</span>{' '}
                  <span className="kinetic-word text-[#2D72C4]">sustainability</span>{' '}
                  <Recycle className="kinetic-word inline-block align-[-0.08em] text-[#88BDF2]" aria-hidden="true" />
                </h1>

                <p className="mt-6 text-lg text-stone-600 leading-relaxed max-w-xl">
                  EcoLoop AI connects organizations with surplus materials, equipment, and
                  byproducts to those who can use them — keeping resources in productive
                  loops and waste out of landfills.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link to="/receiver/discover">
                    <Button size="lg">
                      Explore resources <ArrowRight size={18} />
                    </Button>
                  </Link>
                  <Link to="/provider/list-resource">
                    <Button variant="secondary" size="lg">
                      List a resource <Package size={18} />
                    </Button>
                  </Link>
                  <Link to="/#how-it-works">
                    <Button variant="outline" size="lg">How it works</Button>
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-stone-600">
                  <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[#2D72C4]" /> Lister and seeker modes</span>
                  <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[#2D72C4]" /> Verified exchange tracking</span>
                </div>
              </div>

              <div className="relative hidden lg:block animate-fade-in-up" style={{ animationDelay: '0.15s', transform: `translate(${heroTransformX}px, ${heroTransformY}px)` }}>
                <div className="relative">
                  <div className="absolute -inset-10 orbit-ring animate-spin-slow opacity-70" />
                  <div className="absolute -inset-4 orbit-ring opacity-50" />

                  <div className="absolute -top-10 left-8 z-10 flex items-center gap-2 rounded-2xl border border-[#88BDF2]/50 bg-white px-4 py-2.5 text-sm font-bold text-[#1E4E8C] shadow-[0_4px_18px_rgba(136,189,242,0.25)] float-lift">
                    <Leaf size={16} className="text-[#2D72C4]" /> Resources in circulation
                  </div>

                  <div className="absolute -bottom-10 right-6 z-10 flex items-center gap-2 rounded-2xl border border-[#88BDF2]/60 bg-white px-4 py-2.5 text-sm font-bold text-[#1E4E8C] shadow-[0_4px_20px_rgba(136,189,242,0.3)] float-lift-delayed">
                    <Truck size={16} className="text-[#2D72C4]" /> Verified handover
                  </div>

                  <div className="relative rounded-[28px] border border-[#88BDF2]/40 bg-white p-6 shadow-[0_8px_30px_rgba(136,189,242,0.2)]">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[#F0F7FD] flex items-center justify-center border border-[#88BDF2]/30">
                          <Recycle className="text-[#2D72C4]" size={18} />
                        </div>
                        <span className="font-semibold text-stone-800">A resource finds a new use</span>
                      </div>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1E4E8C] bg-[#E1EFFB] px-2.5 py-1 rounded-full border border-[#88BDF2]/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#88BDF2] animate-pulse" /> Secure
                      </span>
                    </div>

                    <div className="space-y-3">
                      {[
                        { title: 'Lister lists a resource', detail: 'Share what is available for reuse', icon: Package },
                        { title: 'Seeker finds a match', detail: 'Discover by category and location', icon: Leaf },
                        { title: 'Both sides complete a handover', detail: 'Track verified recovery activity', icon: Truck },
                      ].map((row, i) => (
                        <div
                          key={i}
                          className="group flex items-center gap-3 rounded-xl border border-[#88BDF2]/30 bg-[#F8FAFC] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#88BDF2] hover:bg-[#F0F7FD]"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white border border-[#88BDF2]/30">
                            <row.icon className="text-[#2D72C4]" size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-semibold text-stone-800">{row.title}</p>
                            <p className="truncate text-xs text-stone-500">{row.detail}</p>
                          </div>
                          <CheckCircle2 className="shrink-0 text-[#2D72C4]" size={18} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="absolute -top-4 -right-4 w-20 h-20 bg-white border border-[#88BDF2]/40 rounded-2xl shadow-lg flex items-center justify-center scroll-float">
                    <Leaf className="text-[#2D72C4]" size={32} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[#88BDF2]/30 bg-white/80 backdrop-blur-sm">
          <div className="w-full px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { icon: Package, title: 'List resources', description: 'Share available materials' },
                { icon: Sparkles, title: 'Find matches', description: 'Connect supply with need' },
                { icon: Truck, title: 'Plan pickup', description: 'Coordinate handovers' },
                { icon: Recycle, title: 'Track recovery', description: 'Review verified activity' },
              ].map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex items-center gap-3 rounded-2xl border border-[#88BDF2]/30 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md hover:border-[#88BDF2]/60">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0F7FD] text-[#2D72C4] border border-[#88BDF2]/30">
                    <Icon size={22} />
                  </div>
                  <div>
                    <p className="font-bold text-stone-800">{title}</p>
                    <p className="text-sm text-stone-500">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-24 scroll-mt-16 bg-white">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <p className="text-sm font-bold text-[#2D72C4] uppercase tracking-wider mb-3">How it works</p>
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
                { icon: Package, title: 'List resources', text: 'Listers post surplus materials, byproducts, or equipment with photos and specs in minutes.' },
                { icon: Sparkles, title: 'AI matches', text: 'Our matching engine pairs listings with seekers based on need, location, and compatibility.' },
                { icon: Truck, title: 'Exchange & track', text: 'Coordinate pickup or delivery, then track the impact of every completed loop.' },
              ].map((step, i) => (
                <div key={i} className="relative group">
                  <div className="rounded-[28px] border border-[#88BDF2]/30 bg-white p-8 h-full transition-all duration-300 hover:shadow-xl hover:shadow-[#88BDF2]/15 hover:border-[#88BDF2] hover:-translate-y-1">
                    <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#88BDF2]/40 bg-[#F0F7FD] shadow-[0_4px_16px_rgba(136,189,242,0.2)]">
                      <step.icon className="text-[#2D72C4]" size={26} />
                    </div>
                    <div className="absolute top-6 right-6 text-5xl font-extrabold text-[#88BDF2]/30 group-hover:text-[#88BDF2] transition-colors">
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

        <section className="py-24 bg-gradient-to-b from-[#F8FAFC] to-white border-y border-[#88BDF2]/20">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-8">
              <div id="for-providers" className="relative scroll-mt-16 overflow-hidden rounded-[30px] border border-[#88BDF2]/40 bg-gradient-to-br from-white via-[#F0F7FD] to-white p-10 text-stone-900 shadow-[0_8px_30px_rgba(136,189,242,0.18)] lg:p-12">
                <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/3 rounded-full bg-[#88BDF2]/15 blur-3xl" />
                <div className="relative">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E1EFFB] text-sm font-semibold mb-5 border border-[#88BDF2]/40 text-[#1E4E8C]">
                    <Building2 size={15} /> For Listers
                  </div>
                  <h3 className="font-display font-extrabold text-3xl mb-4 text-stone-900">Offload surplus, cut costs</h3>
                  <p className="text-stone-600 leading-relaxed mb-6">
                    Turn materials you'd pay to dispose of into resources someone else needs.
                    Reduce waste-handling fees and meet your sustainability targets.
                  </p>
                  <ul className="space-y-3 mb-8">
                    {['Free listings for any surplus type', 'AI finds the right seeker automatically', 'Track diversion metrics for ESG reporting'].map((t) => (
                      <li key={t} className="flex items-start gap-2.5">
                        <CheckCircle2 className="text-[#2D72C4] mt-0.5 shrink-0" size={18} />
                        <span className="text-stone-600 text-sm">{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/register">
                    <Button variant="secondary" size="lg">
                      Become a Lister <ArrowRight size={18} />
                    </Button>
                  </Link>
                </div>
              </div>

              <div id="for-receivers" className="relative scroll-mt-16 overflow-hidden rounded-[30px] border border-[#88BDF2]/40 bg-gradient-to-br from-white via-[#F0F7FD] to-white p-10 text-stone-900 shadow-[0_8px_30px_rgba(136,189,242,0.18)] lg:p-12">
                <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/3 rounded-full bg-[#88BDF2]/15 blur-3xl" />
                <div className="relative">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E1EFFB] text-sm font-semibold mb-5 border border-[#88BDF2]/40 text-[#1E4E8C]">
                    <Leaf size={15} /> For Seekers
                  </div>
                  <h3 className="font-display font-extrabold text-3xl mb-4 text-stone-900">Source materials, sustainably</h3>
                  <p className="text-stone-600 leading-relaxed mb-6">
                    Find the surplus materials, equipment, or byproducts your operation needs —
                    often at lower cost and with a fraction of the carbon footprint.
                  </p>
                  <ul className="space-y-3 mb-8">
                    {['AI-matched listings based on your needs', 'Filter by location, quantity, and condition', 'Build a network of reliable suppliers'].map((t) => (
                      <li key={t} className="flex items-start gap-2.5">
                        <CheckCircle2 className="text-[#2D72C4] mt-0.5 shrink-0" size={18} />
                        <span className="text-stone-600 text-sm">{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/register">
                    <Button variant="secondary" size="lg">
                      Become a Seeker <ArrowRight size={18} />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="impact" className="py-24 scroll-mt-16 bg-white">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-sm font-bold text-[#2D72C4] uppercase tracking-wider mb-3">Our impact</p>
                <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-stone-900 text-balance mb-5">
                  Measurable change, visible in every loop
                </h2>
                <p className="text-stone-600 leading-relaxed mb-8">
                  Every exchange on EcoLoop AI is tracked, measured, and reported. See exactly how
                  much waste your organization diverts and the carbon you avoid — all in real time.
                </p>
                <Link to="/register">
                  <Button size="lg">
                    Start tracking your impact <ArrowRight size={18} />
                  </Button>
                </Link>
              </div>

              <div className="relative flex items-center">
                <div className="absolute inset-0 rounded-[30px] bg-gradient-to-br from-[#88BDF2]/20 to-[#C7E1F8]/30 blur-2xl" />
                <div className="relative w-full rounded-[30px] border border-[#88BDF2]/40 bg-white p-7 shadow-xl shadow-[#88BDF2]/15 sm:p-9">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0F7FD] text-[#2D72C4] border border-[#88BDF2]/30">
                    <Recycle size={28} />
                  </div>
                  <h3 className="font-display text-xl font-bold text-stone-900">Impact built from verified activity</h3>
                  <p className="mt-3 leading-relaxed text-stone-600">
                    EcoLoop records accepted recovery reviews and completed exchanges so you can review your resource activity.
                  </p>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-[#F0F7FD] p-4 border border-[#88BDF2]/20">
                      <p className="font-semibold text-stone-800">Verified reviews</p>
                      <p className="mt-1 text-sm text-stone-500">Confirmed resource classification</p>
                    </div>
                    <div className="rounded-xl bg-[#F0F7FD] p-4 border border-[#88BDF2]/20">
                      <p className="font-semibold text-stone-800">Completed exchanges</p>
                      <p className="mt-1 text-sm text-stone-500">Recorded handover milestones</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-gradient-to-b from-white to-[#F0F7FD] border-t border-[#88BDF2]/30 py-24">
          <div className="absolute left-1/2 top-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#88BDF2]/10 blur-3xl pointer-events-none" />
          <div className="relative w-full px-4 sm:px-6 lg:px-8 text-center">
            <Recycle className="text-[#88BDF2] mx-auto mb-6 float-lift" size={48} />
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-stone-900 text-balance">
              Ready to close the loop?
            </h2>
            <p className="mt-5 text-lg text-stone-600 max-w-xl mx-auto">
              Join the circular economy today. It's free to sign up and start exchanging.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/register">
                <Button size="lg">
                  Create your account <ArrowRight size={18} />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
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
