import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Compass, Mail, MapPin, MessageCircle } from 'lucide-react';
import { api, errorMessage } from '@/services/api';
import { useUIStore } from '@/store/ui';
import { useCmsPage } from '@/hooks/useShop';
import type { CmsPage } from '@/types';
import { date } from '@/utils/format';
import { Button, Card, ErrorState, Input, SectionHeading, Spinner, Textarea } from '@/components/ui';

export function CmsPageRoute({ slug: slugProp }: { slug?: string }) {
  const { slug: slugParam } = useParams();
  const slug = slugProp ?? slugParam ?? 'about';
  const page = useCmsPage(slug);
  if (page.isLoading) return <div className="mx-auto max-w-4xl px-4 py-10"><Spinner /></div>;
  if (page.isError || !page.data) return <div className="mx-auto max-w-4xl px-4 py-10"><ErrorState message="That page could not be found." /></div>;
  const content = page.data as CmsPage;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-ink to-gray-800 px-6 py-12 text-white sm:px-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-400">Monkey Market</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{content.title}</h1>
        <p className="mt-3 max-w-2xl text-gray-300">{content.subtitle}</p>
        <p className="mt-6 text-xs text-gray-500">Last updated {date(content.updatedAt)}</p>
      </div>
      <div className="mt-8 grid gap-6">
        {content.sections.map((section, index) => (
          <Card key={index} className="p-6 sm:p-8">
            <div className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">{index + 1}</span><div><h2 className="text-lg font-bold text-ink dark:text-white">{section.heading}</h2><p className="mt-2 leading-relaxed text-gray-600 dark:text-gray-300">{section.body}</p></div></div>
          </Card>
        ))}
      </div>
      <div className="mt-10 text-center"><Link to="/contact" className="text-sm font-semibold text-brand-600 hover:underline">Still have questions? Contact us →</Link></div>
    </div>
  );
}

export function ContactPage() {
  const { toast } = useUIStore();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [reference, setReference] = useState('');
  const submit = useMutation({
    mutationFn: () => api.post<{ reference: string }>('/contact', form),
    onSuccess: (response) => { setReference(response.data.reference); setForm({ name: '', email: '', subject: '', message: '' }); toast('Your message has been sent.'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const field = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <SectionHeading title="Get in touch" subtitle="Our team typically responds within one business day." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="p-5"><Mail className="h-5 w-5 text-brand-500" /><h3 className="mt-3 font-semibold">Email support</h3><p className="mt-1 text-sm text-gray-500">support@monkeymarket.test</p></Card>
          <Card className="p-5"><MessageCircle className="h-5 w-5 text-brand-500" /><h3 className="mt-3 font-semibold">Seller support</h3><p className="mt-1 text-sm text-gray-500">sellers@monkeymarket.test</p></Card>
          <Card className="p-5"><MapPin className="h-5 w-5 text-brand-500" /><h3 className="mt-3 font-semibold">Head office</h3><p className="mt-1 text-sm text-gray-500">1 Market Street, Suite 200, New York, NY 10001</p></Card>
        </div>
        <Card className="p-6 lg:col-span-2">
          {reference ? <div className="rounded-xl bg-emerald-50 p-5 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">Thanks for reaching out. Your reference is <strong>{reference}</strong>. <button onClick={() => setReference('')} className="ml-2 underline">Send another message</button></div> : (
            <form onSubmit={(event: FormEvent) => { event.preventDefault(); submit.mutate(); }} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2"><Input label="Your name" value={form.name} onChange={field('name')} required minLength={2} /><Input label="Email address" type="email" value={form.email} onChange={field('email')} required /></div>
              <Input label="Subject" value={form.subject} onChange={field('subject')} required minLength={2} />
              <Textarea label="How can we help?" value={form.message} onChange={field('message')} rows={6} required minLength={10} />
              <Button type="submit" loading={submit.isPending}>Send message</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <Compass className="h-16 w-16 text-brand-500" />
      <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-brand-500">404 · Lost in the jungle</p>
      <h1 className="mt-3 text-4xl font-bold text-ink dark:text-white">This page wandered off</h1>
      <p className="mt-3 text-gray-500">The link may be broken or the page may have moved. Let's get you back to the marketplace.</p>
      <div className="mt-8 flex gap-3"><Link to="/"><Button>Back home</Button></Link><Link to="/shop"><Button variant="outline">Browse products</Button></Link></div>
    </div>
  );
}
