import { site, socialLinks } from '../data/site';

export const organizationId = `${site.url}/#organization`;
export const websiteId = `${site.url}/#website`;

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).href;
}

export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'ProfessionalService'],
    '@id': organizationId,
    name: site.name,
    alternateName: site.shortName,
    url: site.url,
    description: site.description,
    email: site.email,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/favicon-512.png'),
      width: 512,
      height: 512,
    },
    image: absoluteUrl('/og-image.png'),
    founder: {
      '@type': 'Person',
      name: site.founder,
      jobTitle: 'Fundador y Arquitecto de Automatización e IA',
      url: absoluteUrl('/sobre-orinoco/'),
      sameAs: site.socials.map((social) => social.url),
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      email: site.email,
      availableLanguage: ['es'],
      areaServed: site.serviceArea,
    },
    areaServed: site.serviceArea.map((area) => ({
      '@type': 'Place',
      name: area,
    })),
    knowsAbout: [
      'Automatización de operaciones B2B',
      'n8n self-hosted',
      'Agentes de IA para WhatsApp y CRM',
      'Conciliación automatizada de facturas y ERP',
      'Reactivación de pipeline CRM',
      'Ingeniería de procesos con control humano',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Sistemas Operativos con IA — Orinoco AI Solutions',
      itemListElement: [
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Agente Comercial y Soporte 24/7 (WhatsApp + CRM + PDF)',
            url: absoluteUrl('/servicios/chatbots-y-agentes-de-ia/'),
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Operador Documental y Conciliación de Facturas → ERP',
            url: absoluteUrl('/servicios/automatizacion-de-procesos/'),
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Motor de Reactivación de Pipeline y Conexión de Sistemas CRM',
            url: absoluteUrl('/servicios/integraciones-entre-herramientas/'),
          },
        },
      ],
    },
    sameAs: socialLinks.map((social) => social.url),
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId,
    name: site.name,
    url: site.url,
    description: site.description,
    inLanguage: 'es',
    publisher: { '@id': organizationId },
  };
}

export function breadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

export function faqSchema(items: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function serviceSchema(input: {
  name: string;
  description: string;
  url: string;
  image?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: input.name,
    description: input.description,
    serviceType: input.name,
    category: 'Automatización de operaciones B2B e IA aplicada',
    url: absoluteUrl(input.url),
    ...(input.image ? { image: absoluteUrl(input.image) } : {}),
    provider: { '@id': organizationId },
    areaServed: site.serviceArea.map((area) => ({
      '@type': 'Place',
      name: area,
    })),
    audience: {
      '@type': 'BusinessAudience',
      audienceType: 'Empresas B2B de 15 a 150 empleados (COOs, CFOs y CEOs)',
    },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl('/contacto/'),
      availability: 'https://schema.org/InStock',
      eligibleRegion: site.serviceArea,
    },
    availableLanguage: 'es',
  };
}

export function articleSchema(input: {
  title: string;
  description: string;
  url: string;
  image: string;
  datePublished: Date;
  dateModified?: Date;
  category: string;
  keyword: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    url: absoluteUrl(input.url),
    mainEntityOfPage: absoluteUrl(input.url),
    image: [absoluteUrl(input.image)],
    datePublished: input.datePublished.toISOString(),
    dateModified: (input.dateModified ?? input.datePublished).toISOString(),
    articleSection: input.category,
    keywords: [input.keyword],
    inLanguage: 'es',
    author: {
      '@type': 'Person',
      name: site.founder,
      url: absoluteUrl('/sobre-orinoco/'),
    },
    publisher: { '@id': organizationId },
  };
}

export function webPageSchema(input: {
  url: string;
  name: string;
  description: string;
  dateModified: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${absoluteUrl(input.url)}#webpage`,
    url: absoluteUrl(input.url),
    name: input.name,
    description: input.description,
    inLanguage: 'es',
    dateModified: input.dateModified,
    isPartOf: { '@id': websiteId },
    about: { '@id': organizationId },
  };
}

export function videoObjectSchema(input: {
  name: string;
  description: string;
  thumbnailUrl: string;
  contentUrl: string;
  duration: string;
  uploadDate: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: input.name,
    description: input.description,
    thumbnailUrl: [absoluteUrl(input.thumbnailUrl)],
    contentUrl: absoluteUrl(input.contentUrl),
    duration: input.duration,
    uploadDate: input.uploadDate,
    inLanguage: 'es',
    publisher: { '@id': organizationId },
  };
}
