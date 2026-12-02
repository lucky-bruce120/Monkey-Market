export type CmsPage = { slug: string; title: string; subtitle: string; sections: { heading: string; body: string }[]; updatedAt: string };

const updatedAt = '2026-11-01T00:00:00.000Z';

const pages: Record<string, CmsPage> = {
  about: {
    slug: 'about', title: 'About Monkey Market', subtitle: 'A smarter way to shop the world.', updatedAt,
    sections: [
      { heading: 'Our mission', body: 'Monkey Market connects buyers and independent sellers across the globe in one trustworthy, easy-to-use marketplace. We combine great prices, choice and buyer protection so everyone can shop smart.' },
      { heading: 'Why the monkey?', body: 'Monkeys are curious, clever and social. Those are the traits we bring to commerce: smart discovery, playful simplicity and a community built on trust.' },
      { heading: 'Our promise', body: 'Verified sellers, transparent pricing, secure payments and real human support. If something goes wrong, our refund and dispute process protects you.' },
    ],
  },
  contact: {
    slug: 'contact', title: 'Contact us', subtitle: 'We are here to help, every day.', updatedAt,
    sections: [
      { heading: 'Customer support', body: 'Email support@monkeymarket.test or use the contact form below. Our team typically replies within one business day.' },
      { heading: 'Seller support', body: 'Sellers can write to sellers@monkeymarket.test for verification, payouts and marketplace policy questions.' },
      { heading: 'Head office', body: 'Monkey Market, 1 Market Street, Suite 200, New York, NY 10001, United States.' },
    ],
  },
  help: {
    slug: 'help', title: 'Help center', subtitle: 'Answers to the questions we hear most.', updatedAt,
    sections: [
      { heading: 'How do I track my order?', body: 'Open My Orders and select an order to see its live status, seller shipments and tracking numbers.' },
      { heading: 'How do refunds work?', body: 'Request a refund from your order page. Our team reviews the request, then issues it through the original payment provider once approved.' },
      { heading: 'How do I become a seller?', body: 'Create a seller account with your business details, verify your email and submit your store for review. Once approved, you can list products.' },
      { heading: 'Which payments are supported?', body: 'Cards via Stripe, PayPal and supported mobile money options (MTN MoMo and Airtel Money) depending on your country.' },
    ],
  },
  'return-refund': {
    slug: 'return-refund', title: 'Return & refund policy', subtitle: 'Shop with confidence.', updatedAt,
    sections: [
      { heading: 'Return window', body: 'Most items may be returned within 30 days of delivery if they are unused and in original packaging. Some categories have shorter windows as noted on the product page.' },
      { heading: 'How to request', body: 'Go to My Orders, choose the order and select Request refund. Include a short reason. We review requests within 48 hours.' },
      { heading: 'Refund timing', body: 'Approved refunds are returned to the original payment method. Banks and payment providers may take 5-10 business days to post the credit.' },
    ],
  },
  privacy: {
    slug: 'privacy', title: 'Privacy policy', subtitle: 'How we handle your information.', updatedAt,
    sections: [
      { heading: 'What we collect', body: 'Account details, delivery addresses, order history, support messages and technical data needed to keep the marketplace secure.' },
      { heading: 'How we use it', body: 'To process orders, protect accounts, improve search and recommendations, and meet legal obligations. We never sell personal data.' },
      { heading: 'Your choices', body: 'You can update your profile, manage notification preferences and request account deletion from your profile settings.' },
      { heading: 'Payments', body: 'Card details are handled by our payment providers. Monkey Market never stores full card numbers or CVV codes.' },
    ],
  },
  terms: {
    slug: 'terms', title: 'Terms & conditions', subtitle: 'The rules of the marketplace.', updatedAt,
    sections: [
      { heading: 'Accounts', body: 'You must provide accurate information and keep your credentials secure. You are responsible for activity on your account.' },
      { heading: 'Listings', body: 'Sellers must list authentic products, respect intellectual property and maintain accurate stock and pricing.' },
      { heading: 'Orders', body: 'An order is accepted when payment is verified. Prices and stock are validated before acceptance.' },
      { heading: 'Liability', body: 'Monkey Market provides the platform. Sellers are responsible for their products and fulfillment.' },
    ],
  },
};

export function getPage(slug: string) {
  const page = pages[slug];
  if (!page) return null;
  return page;
}

export function allPages() {
  return Object.values(pages).map(({ sections: _sections, ...rest }) => rest);
}

export async function submitContact(input: any) {
  // In a deployed environment this would also deliver an email to support.
  return { received: true, reference: `CT-${Date.now().toString(36).toUpperCase()}`, email: input.email };
}
