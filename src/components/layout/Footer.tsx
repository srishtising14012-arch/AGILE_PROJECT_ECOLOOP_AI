import { Link } from 'react-router-dom';
import { Recycle, Mail, Github, Linkedin, Twitter } from 'lucide-react';
import Logo from '@/components/ui/Logo';

export default function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700">
                <Recycle className="text-white" size={26} strokeWidth={2.5} />
              </div>
              <span className="font-display font-extrabold text-xl text-white">
                EcoLoop<span className="text-forest-400"> AI</span>
              </span>
            </div>
            <p className="text-sm text-stone-400 max-w-md leading-relaxed">
              The circular resource exchange platform connecting providers and receivers
              to eliminate waste and keep resources in productive use — powered by AI matching.
            </p>
            <div className="flex gap-3 mt-6">
              {[Github, Linkedin, Twitter].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-stone-800 hover:bg-forest-700 transition-colors"
                  aria-label="Social link"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4 text-sm">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/#how-it-works" className="hover:text-forest-400 transition-colors">How it works</Link></li>
              <li><Link to="/#for-providers" className="hover:text-forest-400 transition-colors">For Providers</Link></li>
              <li><Link to="/#for-receivers" className="hover:text-forest-400 transition-colors">For Receivers</Link></li>
              <li><Link to="/register" className="hover:text-forest-400 transition-colors">Get started</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4 text-sm">Company</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/#impact" className="hover:text-forest-400 transition-colors">Our Impact</Link></li>
              <li><a href="#" className="hover:text-forest-400 transition-colors">About us</a></li>
              <li><a href="mailto:hello@ecoloop.ai" className="inline-flex items-center gap-1.5 hover:text-forest-400 transition-colors"><Mail size={14} /> Contact</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone-800 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-stone-500">
            &copy; {new Date().getFullYear()} EcoLoop AI. Building a zero-waste future, one loop at a time.
          </p>
          <div className="flex gap-5 text-xs text-stone-500">
            <a href="#" className="hover:text-stone-300">Privacy</a>
            <a href="#" className="hover:text-stone-300">Terms</a>
            <a href="#" className="hover:text-stone-300">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
