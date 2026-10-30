import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Building2, GraduationCap, Recycle, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';

const features = [
  {
    icon: Recycle,
    title: 'Share what you no longer need',
    text: 'List books, electronics, clothes, and campus essentials for giveaways, borrowing, exchanges, or sale.',
  },
  {
    icon: Building2,
    title: 'Find it by hostel block',
    text: 'Browse VIT student listings by block A, B, C, D, E, F, G, J, or S.',
  },
  {
    icon: ShieldCheck,
    title: 'Student-only access',
    text: 'Campus access requires a verified @vitstudent.ac.in email. Your email and room details are never listed publicly.',
  },
];

export default function VITCampusPage() {
  return (
    <div className="min-h-screen bg-white text-stone-900">
      <Navbar />
      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 mesh-pattern opacity-60" />
          <div className="relative grid w-full gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#88BDF2]/40 bg-[#F0F7FD] px-4 py-2 text-sm font-semibold text-[#1E4E8C]">
                <GraduationCap size={17} className="text-[#2D72C4]" /> EcoLoop Campus Community
              </span>
              <h1 className="mt-6 max-w-3xl font-display text-4xl font-extrabold leading-tight text-stone-900 sm:text-5xl lg:text-6xl">
                VIT Vellore.
                <span className="block text-[#2D72C4]">
                  Share more. Waste less.
                </span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-600">
                A student-only place to pass useful things along, find everyday essentials nearby,
                and keep good stuff in circulation across campus.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/vit/access">
                  <Button size="lg" className="w-full sm:w-auto">
                    Enter campus community <ArrowRight size={18} />
                  </Button>
                </Link>
                <Link to="/">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">Back to EcoLoop AI</Button>
                </Link>
              </div>
              <p className="mt-4 text-sm text-stone-500">Use your existing EcoLoop account or create one with a verified VIT student email.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {features.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-3xl border border-[#88BDF2]/30 bg-white p-6 shadow-sm shadow-[#88BDF2]/10 backdrop-blur">
                  <span className="inline-flex rounded-2xl bg-[#F0F7FD] p-3 text-[#2D72C4] border border-[#88BDF2]/20"><Icon size={22} /></span>
                  <h2 className="mt-4 font-display text-lg font-bold text-stone-900">{title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full px-4 pb-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 rounded-3xl border border-[#88BDF2]/30 bg-[#F8FAFC] p-7 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-stone-900"><BookOpen size={20} className="text-[#2D72C4]" />One EcoLoop account, both sides of sharing</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
                Students can list items and discover items with the same account. Campus listings stay separate from the main resource marketplace.
              </p>
            </div>
            <Link to="/vit/access" className="shrink-0">
              <Button size="lg" className="w-full sm:w-auto">Get started</Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
