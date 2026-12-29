export const site = {
  name: 'Orinoco AI Solutions',
  shortName: 'Orinoco AI',
  url: 'https://orinocoaisolutions.com',
  description:
    'Automatización de operaciones B2B e IA aplicada para empresas de 15 a 150 empleados en España y LATAM. Respuesta WhatsApp <15 s, conciliación de facturas y reactivación CRM.',
  email: 'hola@orinocoaisolutions.com',
  founder: 'Peter Córdova',
  locale: 'es_ES',
  language: 'es',
  location: 'Ciudad Bolívar, Venezuela',
  serviceArea: ['Latinoamérica', 'España'],
  socials: [
    {
      name: 'X',
      handle: '@petercordovadev',
      url: 'https://x.com/petercordovadev',
    },
    {
      name: 'LinkedIn',
      handle: 'petercordovadev',
      url: 'https://www.linkedin.com/in/petercordovadev/',
    },
  ],
  // Cuando exista la página de empresa, añade aquí la URL y aparecerá en el footer y en sameAs.
  linkedinCompany: 'https://www.linkedin.com/company/orinoco-ai-solutions/' as string | null,
  nav: [
    { label: 'Inicio', href: '/' },
    { label: 'Servicios', href: '/servicios/' },
    { label: 'Calculadora ROI', href: '/calculadora-roi/' },
    { label: 'Blog', href: '/blog/' },
    { label: 'Sobre Orinoco', href: '/sobre-orinoco/' },
    { label: 'Contacto', href: '/contacto/' },
  ],
};

export const socialLinks = [
  ...site.socials,
  ...(site.linkedinCompany
    ? [{ name: 'LinkedIn empresa', handle: 'Orinoco AI Solutions', url: site.linkedinCompany }]
    : []),
];
