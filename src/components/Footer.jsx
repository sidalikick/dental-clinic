import React from 'react';
import { Phone, MapPin, Clock, ExternalLink } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export default function Footer() {
  const { clinicInfo } = useClinic();
  const clinicName = clinicInfo?.name || 'عيادة طب الأسنان';
  const cleanPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  return (
    <footer className="bg-slate-950 text-slate-300 mt-auto pb-20 md:pb-0 print:hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-3">
            <h3 className="text-base sm:text-lg font-bold text-white break-words">
              {clinicName}
            </h3>
            <p className="text-slate-400 leading-relaxed text-xs sm:text-sm max-w-xs">
              رعاية طبية دقيقة في طب وجراحة وتجميل الأسنان، مع حجز إلكتروني سريع ومتابعة فورية للدور.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold tracking-wide text-slate-400">
              أوقات العمل
            </h4>
            <div className="flex items-center gap-2.5 text-slate-200 font-medium">
              <Clock size={16} className="text-teal-400 shrink-0" />
              <span dir="ltr">{clinicInfo?.workingHours || '09:00 - 17:00'}</span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold tracking-wide text-slate-400">
              التواصل والموقع
            </h4>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Phone size={16} className="text-teal-400 shrink-0" />
                {cleanPhone ? (
                  <a
                    href={`tel:${cleanPhone}`}
                    dir="ltr"
                    className="text-slate-200 hover:text-white transition-colors font-medium"
                  >
                    {clinicInfo.phone}
                  </a>
                ) : (
                  <span className="text-slate-500">غير متوفر</span>
                )}
              </div>
              {clinicInfo?.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin size={16} className="text-teal-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-slate-300 leading-relaxed">{clinicInfo.address}</p>
                    {clinicInfo?.mapsLink && (
                      <a
                        href={clinicInfo.mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-teal-400 hover:underline"
                      >
                        فتح في خرائط Google
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-slate-800/80 text-center text-xs text-slate-500">
          جميع الحقوق محفوظة &copy; {new Date().getFullYear()} — {clinicName}
        </div>
      </div>
    </footer>
  );
}
