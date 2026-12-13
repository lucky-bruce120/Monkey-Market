import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Send, Twitter } from 'lucide-react';
import { api, errorMessage } from '@/services/api';
import { useI18n } from '@/hooks/useI18n';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { Logo } from './Logo';
import { Button, Input } from './ui';

export function Footer() {
  const { toast } = useUIStore();
  const { user } = useAuthStore();
  const groups = [
    { title: 'Shop', links: [['All products', '/shop'], ['Flash deals', '/flash-deals'], ['Best sellers', '/best-sellers'], ['New arrivals', '/new-arrivals'], ['Featured', '/featured']] },
    { title: 'Customer care', links: [['Help center', '/help'], ['My orders', '/orders'], ['Returns & refunds', '/return-refund'], ['Shipping info', '/help#shipping'], ['Contact us', '/contact']] },
    { title: 'Company', links: [['About us', '/about'], ['Become a seller', '/register/seller'], ...(user?.role === 'SELLER' ? [['Seller dashboard', '/seller']] : []), ['Privacy policy', '/privacy'], ['Terms & conditions', '/terms']] },
  ];
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const subscribe = useMutation({
    mutationFn: () => api.post('/contact', { name: 'Newsletter subscriber', email, subject: 'Newsletter subscription', message: 'Please add me to the Monkey Market newsletter.' }),
    onSuccess: () => { toast('Subscribed. Check your inbox.'); setEmail(''); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  return (
    <footer className="mt-16 bg-ink text-gray-300">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-400">
              An online marketplace for independent sellers. Shop products from around the world with tracked delivery and secure payments.
            </p>
            <div className="mt-5 flex gap-2">
              {[Facebook, Instagram, Twitter, Linkedin].map((Icon, i) => (
                <a key={i} href="https://example.com" target="_blank" rel="noreferrer" aria-label="Social link" className="rounded-lg border border-gray-700 p-2 text-gray-400 transition hover:border-brand-500 hover:text-brand-400"><Icon className="h-4 w-4" /></a>
              ))}
            </div>
            <div className="mt-6">
              <p className="text-sm font-semibold text-white">Get deals in your inbox</p>
              <form onSubmit={(e) => { e.preventDefault(); if (email) subscribe.mutate(); }} className="mt-2 flex max-w-sm gap-2">
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="border-gray-700 bg-gray-800 text-white" />
                <Button type="submit" loading={subscribe.isPending} aria-label="Subscribe"><Send className="h-4 w-4" /></Button>
              </form>
            </div>
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-bold uppercase tracking-wide text-white">{t(group.title, group.title)}</h3>
              <ul className="mt-4 space-y-2.5">
                {group.links.map(([label, href]) => <li key={label}><Link to={href} className="text-sm text-gray-400 transition hover:text-brand-400">{t(label, label)}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-4 border-t border-gray-800 pt-6 text-sm text-gray-400 sm:grid-cols-2 lg:grid-cols-4">
          <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-500" /> Rwanda</span>
          <span className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-500" /> support@monkeymarket.com</span>
          <span className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-500" /> +250 798 819 195</span>
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500" /> All systems operational</span>
          
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-800 pt-6 text-xs text-gray-500">
          <span>© {new Date().getFullYear()} Monkey Market. All rights reserved.</span>
          <span className="flex gap-4"><Link to="/privacy" className="hover:text-white">Privacy</Link><Link to="/terms" className="hover:text-white">Terms</Link><a href="/api-docs" className="hover:text-white">API docs</a></span>
        </div>
      </div>
    </footer>
  );
}
