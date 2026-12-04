import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Download,
  Copy,
  Check,
  ExternalLink,
  Star,
  Printer,
  Palette,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getPublicFunnelUrl } from '../lib/utils';

type PaperSize = 'a5' | 'a4';
type ThemeKey = 'emerald' | 'blue' | 'slate';

const THEMES: Record<
  ThemeKey,
  {
    name: string;
    bgHeader: string;
    accentText: string;
    badgeBg: string;
    border: string;
    qrColor: string;
  }
> = {
  emerald: {
    name: 'Esmeralda',
    bgHeader: 'from-emerald-600 to-teal-700',
    accentText: 'text-emerald-700',
    badgeBg: 'bg-emerald-50 text-emerald-800',
    border: 'border-emerald-200',
    qrColor: '#064e3b',
  },
  blue: {
    name: 'Azul Google',
    bgHeader: 'from-blue-600 to-indigo-700',
    accentText: 'text-blue-700',
    badgeBg: 'bg-blue-50 text-blue-800',
    border: 'border-blue-200',
    qrColor: '#1e3a8a',
  },
  slate: {
    name: 'Grafite Premium',
    bgHeader: 'from-slate-800 to-slate-950',
    accentText: 'text-slate-900',
    badgeBg: 'bg-slate-100 text-slate-800',
    border: 'border-slate-300',
    qrColor: '#0f172a',
  },
};

export const QrPlaquePage: React.FC = () => {
  const { business } = useAuth();
  const { showToast } = useToast();
  const plaqueRef = useRef<HTMLDivElement>(null);

  const [paperSize, setPaperSize] = useState<PaperSize>('a5');
  const [themeKey, setThemeKey] = useState<ThemeKey>('emerald');
  const [headline, setHeadline] = useState('Gostou do nosso atendimento?');
  const [subtext, setSubtext] = useState(
    'Aponte a câmera do seu celular para o QR Code e avalie em menos de 15 segundos!'
  );
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!business) return null;

  const publicUrl = getPublicFunnelUrl(business.slug);
  const theme = THEMES[themeKey];

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showToast('Link do Filtro de Estrelas copiado!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Não foi possível copiar o link.', 'error');
    }
  };

  const handleDownloadPdf = async () => {
    if (!plaqueRef.current) return;
    setDownloading(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(plaqueRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: paperSize,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const maxW = pageWidth - margin * 2;
      const maxH = pageHeight - margin * 2;

      const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
      const renderW = canvas.width * ratio;
      const renderH = canvas.height * ratio;
      const offsetX = (pageWidth - renderW) / 2;
      const offsetY = (pageHeight - renderH) / 2;

      pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH);
      pdf.save(`placa-qr-${business.slug}-${paperSize}.pdf`);
      showToast(`PDF (${paperSize.toUpperCase()}) baixado pronto para impressão!`);
    } catch {
      showToast('Erro ao gerar o PDF da placa. Tente novamente.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
          <Printer className="h-3.5 w-3.5" />
          Arte Pronta para Balcão (A5 / A4)
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
          Placa QR Code & Filtro de Estrelas
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Imprima e deixe no caixa/balcão. Clientes 4–5★ vão para o Google e críticas 1–3★ ficam
          protegidas no seu painel.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 lg:col-span-5">
          {/* Public Link Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-slate-700">Link do seu Filtro de Estrelas</p>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="flex-1 truncate font-mono text-xs text-slate-700">{publicUrl}</span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <Link
              to={`/a/${business.slug}`}
              target="_blank"
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Testar Página Pública (/a/{business.slug})
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Customization Card */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Tamanho da Impressão
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['a5', 'A5 (Balcão)', '148 × 210 mm'],
                    ['a4', 'A4 (Parede)', '210 × 297 mm'],
                  ] as const
                ).map(([size, label, dim]) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPaperSize(size)}
                    className={`rounded-xl border p-3 text-left transition ${
                      paperSize === size
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-bold">{label}</p>
                    <p className="text-[11px] opacity-75">{dim}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Palette className="h-3.5 w-3.5 text-emerald-600" />
                Cor da Placa
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(THEMES) as ThemeKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setThemeKey(key)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                      themeKey === key
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {THEMES[key].name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Chamada Principal
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Instrução</label>
              <textarea
                rows={2}
                value={subtext}
                onChange={(e) => setSubtext(e.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 p-3 text-xs leading-relaxed focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloading
                ? 'Gerando PDF em alta resolução...'
                : `Baixar PDF Pronto para Imprimir (${paperSize.toUpperCase()})`}
            </button>
          </div>
        </div>

        {/* Live Plaque Preview */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-100/80 p-5 sm:p-8 lg:col-span-7">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Pré-visualização da Arte ({paperSize.toUpperCase()})
          </p>

          <div
            ref={plaqueRef}
            className="w-full max-w-[360px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Plaque Header */}
            <div className={`bg-gradient-to-br ${theme.bgHeader} px-6 py-7 text-center text-white`}>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-85">
                Sua opinião importa muito
              </p>
              <h2 className="mt-2 text-2xl font-extrabold leading-tight">{headline}</h2>
              <div className="mt-3 flex items-center justify-center gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-6 w-6 fill-amber-300 text-amber-300" />
                ))}
              </div>
            </div>

            {/* Plaque Body */}
            <div className="px-6 py-6 text-center">
              <p className="text-sm font-extrabold text-slate-900">{business.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">{business.city_neighborhood}</p>

              <div
                className={`mx-auto mt-5 inline-flex flex-col items-center rounded-2xl border-2 ${theme.border} bg-white p-4 shadow-sm`}
              >
                <QRCodeCanvas
                  value={publicUrl}
                  size={188}
                  level="H"
                  fgColor={theme.qrColor}
                  bgColor="#ffffff"
                />
              </div>

              <p className="mt-4 text-xs font-medium leading-relaxed text-slate-600">{subtext}</p>

              <div
                className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold ${theme.badgeBg}`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                1. Abra a câmera • 2. Escaneie • 3. Avalie
              </div>

              <p className="mt-5 border-t border-slate-100 pt-3 font-mono text-[10px] text-slate-400">
                ranklocal • /a/{business.slug}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
