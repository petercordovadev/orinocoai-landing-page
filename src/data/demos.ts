export interface DemoVideo {
  id: 'sistema-comercial' | 'auditoria-documental' | 'reactivacion-presupuestos';
  eyebrow: string;
  title: string;
  summary: string;
  duration: string;
  videoSrc: string;
  posterSrc: string;
  ariaLabel: string;
  serviceSlug: 'chatbots-y-agentes-de-ia' | 'automatizacion-de-procesos' | 'integraciones-entre-herramientas';
  serviceLabel: string;
  highlights: string[];
}

export const demoVideos: DemoVideo[] = [
  {
    id: 'sistema-comercial',
    eyebrow: 'Demostración 01 · Agentes de IA',
    title: 'Atención comercial y cotización en PDF por WhatsApp',
    summary:
      'Flujo en entorno de pruebas: un agente consolida mensajes consecutivos de un prospecto, responde con el contexto adecuado, genera una propuesta formal en PDF y escala la oportunidad a dirección por Telegram para que una persona cierre la llamada.',
    duration: '0:59',
    videoSrc: '/videos/sistema-comercial-24-7.mp4',
    posterSrc: '/videos/sistema-comercial-24-7-poster.jpg',
    ariaLabel:
      'Demostración en video del sistema comercial por WhatsApp con generación de propuesta PDF y aviso ejecutivo por Telegram.',
    serviceSlug: 'chatbots-y-agentes-de-ia',
    serviceLabel: 'Ver servicio de agentes de IA',
    highlights: [
      'Consolidación de mensajes en ráfaga y calificación inicial',
      'Generación automática de propuesta en PDF con datos estructurados',
      'Escalado a una persona por Telegram cuando hay intención de reunión',
    ],
  },
  {
    id: 'auditoria-documental',
    eyebrow: 'Demostración 02 · Automatización de procesos',
    title: 'Conciliación de facturas y bloqueo ante discrepancias',
    summary:
      'Flujo en entorno de pruebas: el sistema lee facturas de proveedor línea por línea, cruza cada SKU contra la orden de compra aprobada y detiene el pago con alerta detallada en Telegram cuando detecta diferencias de precio para revisión humana.',
    duration: '0:59',
    videoSrc: '/videos/auditoria-documental-facturas.mp4',
    posterSrc: '/videos/auditoria-documental-facturas-poster.jpg',
    ariaLabel:
      'Demostración en video de auditoría documental de facturas con cruce de SKU y bloqueo automático por discrepancia de precio.',
    serviceSlug: 'automatizacion-de-procesos',
    serviceLabel: 'Ver automatización de procesos',
    highlights: [
      'Lectura estructurada de líneas y cruce contra orden de compra',
      'Aprobación de facturas dentro de la tolerancia configurada',
      'Bloqueo preventivo y alerta en Telegram con decisión humana',
    ],
  },
  {
    id: 'reactivacion-presupuestos',
    eyebrow: 'Demostración 03 · Integraciones',
    title: 'Seguimiento y reactivación de presupuestos desde el CRM',
    summary:
      'Flujo en entorno de pruebas: un proceso conectado al CRM detecta oportunidades sin actividad, envía un seguimiento breve con contexto real y detiene los envíos automáticos al instante cuando el directivo responde, avisando al ejecutivo de cuenta.',
    duration: '0:54',
    videoSrc: '/videos/reactivacion-presupuestos-crm.mp4',
    posterSrc: '/videos/reactivacion-presupuestos-crm-poster.jpg',
    ariaLabel:
      'Demostración en video del motor de seguimiento de presupuestos conectado a CRM, WhatsApp y alertas de traspaso en Telegram.',
    serviceSlug: 'integraciones-entre-herramientas',
    serviceLabel: 'Ver integraciones entre herramientas',
    highlights: [
      'Lectura de oportunidades sin respuesta en el CRM con reglas anti-spam',
      'Mensaje de seguimiento contextualizado sin tono de plantilla masiva',
      'Detención automática al recibir respuesta y traspaso por Telegram',
    ],
  },
];

export function getDemoByServiceSlug(slug: string): DemoVideo | undefined {
  return demoVideos.find((demo) => demo.serviceSlug === slug);
}
