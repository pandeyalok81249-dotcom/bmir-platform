import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/lib/context';
import AuthModal from '@/components/platform/AuthModal';
import LogoutModal from '@/components/platform/LogoutModal';

export const metadata: Metadata = {
  metadataBase: new URL('https://bmirresearch.in'),
  title: 'Bharat Multisector Innovation & Research | Official Portal',
  description:
    'Enterprise-grade AI research, multidisciplinary engineering, patent intelligence, and global collaboration ecosystem led by independent inventor Binod Pandey, Bhagalpur, Bihar, India.',
  keywords: [
    'Bharat Multisector Innovation & Research',
    'Binod Pandey',
    'Bhagalpur',
    'Bihar',
    'AI Research Platform',
    'Independent Inventor',
    'Indian Patent Office',
    'Green Hydrogen Cylinder',
    'Intelligent Maize Dryer',
    'KRISHI-BODH ONE',
    'BHAVISHYA NIRMAN',
    'AI-SHRUTI',
    'Education & Skill Development',
    'Scientific Research India',
  ],
  authors: [{ name: 'Binod Pandey', url: 'https://bmirresearch.in' }],
  creator: 'Binod Pandey',
  publisher: 'Bharat Multisector Innovation & Research',
  alternates: {
    canonical: 'https://bmirresearch.in',
    languages: {
      'en-US': 'https://bmirresearch.in',
      'hi-IN': 'https://bmirresearch.in/?lang=hi',
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Bharat Multisector Innovation & Research — Research Beyond Boundaries',
    description:
      'Independent multidisciplinary research initiative and AI intelligence workspace for smart agriculture, healthcare, and clean tech.',
    url: 'https://bmirresearch.in',
    siteName: 'Bharat Multisector Innovation & Research',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/assets/bmir_3d_hero_bg.webp',
        width: 1920,
        height: 600,
        alt: 'Bharat Multisector Innovation & Research 3D Scientific Innovation & AI Research Laboratory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bharat Multisector Innovation & Research | Official Portal',
    description:
      'Enterprise-grade AI research, multidisciplinary engineering, and patent intelligence by independent inventor Binod Pandey, Bhagalpur, India.',
    images: ['/assets/bmir_3d_hero_bg.webp'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://bmirresearch.in/#organization',
      name: 'Bharat Multisector Innovation & Research',
      url: 'https://bmirresearch.in',
      logo: 'https://bmirresearch.in/assets/bmir_3d_hero_bg.webp',
      founder: {
        '@type': 'Person',
        name: 'Binod Pandey',
        jobTitle: 'Founder & Independent Inventor',
        telephone: '+91 8340 328914',
        email: 'binod.pandey@bmirresearch.in',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Bhagalpur',
          addressRegion: 'Bihar',
          addressCountry: 'IN',
        },
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Bhagalpur',
        addressRegion: 'Bihar',
        addressCountry: 'IN',
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91 8340 328914',
        contactType: 'research inquiry',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://bmirresearch.in/#website',
      url: 'https://bmirresearch.in',
      name: 'Bharat Multisector Innovation & Research',
      description: 'Official enterprise AI research intelligence and multidisciplinary innovation ecosystem.',
      publisher: {
        '@id': 'https://bmirresearch.in/#organization',
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Manrope:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        {/* Schema.org Structured Data for Google Search Engine */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-[#080F1C] text-gray-100 min-h-screen antialiased selection:bg-[#2878FF] selection:text-white">
        <AppProvider>
          {children}
          <AuthModal />
          <LogoutModal />
        </AppProvider>
      </body>
    </html>
  );
}

