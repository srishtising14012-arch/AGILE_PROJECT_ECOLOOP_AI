import { Link } from 'react-router-dom';
import { Recycle, Mail, Github, Linkedin, Twitter } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[#88BDF2]/30 bg-white text-stone-600">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#88BDF2]/50 bg-[#88BDF2] shadow-[0_2px_12px_rgba(136,189,242,0.35)]">
                <Recycle className="text-white" size={24} strokeWidth={2.5} />
              </div>
              <span className="font-display font-extrabold text-xl text-stone-900">
                EcoLoop<span className="text-[#2D72C4]"> AI</span>
              </span>
            </div>
            <p className="text-sm text-stone-600 max-w-md leading-relaxed">
              The circular resource exchange platform connecting listers and seekers
              to eliminate waste and keep resources in productive use — powered by AI matching.
            </p>
            <div className="flex gap-3 mt-6">
              {[Github, Linkedin, Twitter].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#88BDF2]/40 bg-[#F8FAFC] text-stone-600 transition-colors hover:border-[#88BDF2] hover:bg-[#88BDF2]/20 hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#88BDF2]"
                  aria-label="Social link"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-stone-900 mb-4 text-sm">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/#how-it-works" className="hover:text-[#2D72C4] transition-colors">How it works</Link></li>
              <li><Link to="/#for-providers" className="hover:text-[#2D72C4] transition-colors">For Listers</Link></li>
              <li><Link to="/#for-receivers" className="hover:text-[#2D72C4] transition-colors">For Seekers</Link></li>
              <li><Link to="/register" className="hover:text-[#2D72C4] transition-colors">Get started</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-stone-900 mb-4 text-sm">Company</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/#impact" className="hover:text-[#2D72C4] transition-colors">Our Impact</Link></li>
              <li><Link to="/#impact" className="hover:text-[#2D72C4] transition-colors">About us</Link></li>
              <li><a href="mailto:hello@ecoloop.ai" className="inline-flex items-center gap-1.5 hover:text-[#2D72C4] transition-colors"><Mail size={14} /> Contact</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#88BDF2]/20 pt-6 sm:flex-row">
          <p className="text-xs text-stone-500">
            &copy; {new Date().getFullYear()} EcoLoop AI. Building a zero-waste future, one loop at a time.
          </p>
          <div className="flex gap-5 text-xs text-stone-500">
            <a href="#" className="hover:text-[#2D72C4]">Privacy</a>
            <a href="#" className="hover:text-[#2D72C4]">Terms</a>
            <a href="#" className="hover:text-[#2D72C4]">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
