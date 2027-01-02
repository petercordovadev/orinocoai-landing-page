import type { ImageMetadata } from 'astro';
import auditoriaDocumentalPoster from '../assets/demos/auditoria-documental-facturas-poster.jpg';
import reactivacionPresupuestosPoster from '../assets/demos/reactivacion-presupuestos-crm-poster.jpg';
import sistemaComercialPoster from '../assets/demos/sistema-comercial-24-7-poster.jpg';

export interface DemoVideo {
  id: 'sistema-comercial' | 'auditoria-documental' | 'reactivacion-presupuestos';
  eyebrow: string;
  title: string;
  summary: string;
  duration: string;
  durationIso: string;
  videoSrc: string;
  posterImage: ImageMetadata;
  ariaLabel: string;
  serviceSlug: 'chatbots-y-agentes-de-ia' | 'automatizacion-de-procesos' | 'integraciones-entre-herramientas';
  serviceLabel: string;
  highlights: string[];
}

export const demoVideos: DemoVideo[] = [
  {
    id: 'sistema-comercial',
    eyebrow: 'Demo 01 · Respuesta comercial <15 s',
    title: 'WhatsApp comercial + cotización en PDF sin perder leads en caliente',
    summary:
      'Cuando un prospecto escribe en ráfaga, el sistema consolida sus mensajes, responde en menos de 15 segundos con contexto real, genera la propuesta formal en PDF y avisa al director comercial por Telegram para cerrar la reunión.',
    duration: '0:59',
    durationIso: 'PT59S',
    videoSrc: '/videos/sistema-comercial-24-7.mp4',
    posterImage: sistemaComercialPoster,
    ariaLabel:
      'Demostración en video del sistema comercial por WhatsApp con respuesta en menos de 15 segundos, propuesta PDF y aviso ejecutivo por Telegram.',
    serviceSlug: 'chatbots-y-agentes-de-ia',
    serviceLabel: 'Ver sistemas agénticos B2B',
    highlights: [
      'Respuesta y cualificación automática en <15 s (24/7)',
      'Cotización formal en PDF con datos validados',
      'Escalado inmediato a una persona por Telegram cuando hay intención de cierre',
    ],
  },
  {
    id: 'auditoria-documental',
    eyebrow: 'Demo 02 · Protección de margen EBITDA',
    title: 'Conciliación de facturas: sobrecoste +12% (+676,63 €) bloqueado en 58 s',
    summary:
      'El sistema audita facturas de proveedor línea por línea contra la orden de compra aprobada. Si coincide, aprueba; si detecta un desvío superior a la tolerancia (+12% / +676,63 € en esta prueba), congela el pago y alerta al CFO en Telegram.',
    duration: '0:59',
    durationIso: 'PT59S',
    videoSrc: '/videos/auditoria-documental-facturas.mp4',
    posterImage: auditoriaDocumentalPoster,
    ariaLabel:
      'Demostración en video de conciliación de facturas con cruce de SKU y bloqueo automático ante un sobrecoste de +12% (+676,63 euros).',
    serviceSlug: 'automatizacion-de-procesos',
    serviceLabel: 'Ver automatización de operaciones',
    highlights: [
      'Cruce determinista línea por línea (sin alucinaciones de IA)',
      'Aprobación automática solo dentro de tolerancia financiera',
      'Bloqueo preventivo y alerta móvil al CFO para decisión humana',
    ],
  },
  {
    id: 'reactivacion-presupuestos',
    eyebrow: 'Demo 03 · Recuperación de pipeline',
    title: 'Reactivación de presupuestos enfriados en el CRM (con freno humano)',
    summary:
      'Detecta cotizaciones sin actividad en tu CRM, envía un seguimiento breve con el contexto exacto del caso y se detiene al instante cuando el directivo responde, transfiriendo el hilo al ejecutivo de cuenta.',
    duration: '0:54',
    durationIso: 'PT54S',
    videoSrc: '/videos/reactivacion-presupuestos-crm.mp4',
    posterImage: reactivacionPresupuestosPoster,
    ariaLabel:
      'Demostración en video del motor de reactivación de presupuestos conectado a CRM, WhatsApp y traspaso inmediato por Telegram.',
    serviceSlug: 'integraciones-entre-herramientas',
    serviceLabel: 'Ver conexión de sistemas y CRM',
    highlights: [
      'Detección automática de presupuestos estancados con reglas anti-spam',
      'Seguimiento humano con contexto real (cero plantillas robóticas)',
      'Freno de mano instantáneo al recibir respuesta + aviso por Telegram',
    ],
  },
];

export function getDemoByServiceSlug(slug: string): DemoVideo | undefined {
  return demoVideos.find((demo) => demo.serviceSlug === slug);
}
