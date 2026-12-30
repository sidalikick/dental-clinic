import React from 'react';
import { Phone, MapPin, Clock, ExternalLink } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export default function Footer() {
  const { clinicInfo } = useClinic();
  const cleanPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  return (
    <footer className="bg-slate-900 text-slate-300 py-7 sm:py-9 mt-auto pb-20 md:pb-9 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-sm">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white mb-2.5 break-words">{clinicInfo?.name || 'عيادة الأسنان'}</h3>
          <p className="text-slate-400 leading-relaxed">
            نسعى لتقديم أفضل خدمات العناية بالأسنان والتجميل بأساليب حديثة وتقنيات متطورة لضمان راحتكم وابتسامتكم.
          </p>
        </div>
        
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white mb-3 flex items-center gap-2">
            <Clock size={18} className="text-primary" />
            ساعات العمل
          </h3>
          <ul className="space-y-2">
            <li className="flex justify-between items-center border-b border-slate-700/80 pb-2">
              <span className="text-slate-400">أوقات العمل المعتادة</span>
              <span className="text-primary font-semibold" dir="ltr">{clinicInfo?.workingHours || '09:00 - 17:00'}</span>
            </li>
          </ul>
        </div>
        
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white mb-3">تواصل معنا</h3>
          <ul className="space-y-3">
            <li className="flex items-center gap-3">
              <Phone size={18} className="text-primary shrink-0" />
              {cleanPhone ? (
                <a href={`tel:${cleanPhone}`} dir="ltr" className="hover:text-white transition-colors font-medium">
                  {clinicInfo.phone}
                </a>
              ) : (
                <span>غير متوفر</span>
              )}
            </li>
            {clinicInfo?.address && (
              <li className="flex items-start gap-3">
                <MapPin size={18} className="text-primary shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span>{clinicInfo.address}</span>
                  {clinicInfo?.mapsLink && (
                    <a
                      href={clinicInfo.mapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      عرض الموقع على الخريطة
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </li>
            )}
          </ul>
        </div>
      </div>
      
      <div className="text-center text-xs text-slate-500 mt-7 pt-4 border-t border-slate-800 px-4">
        جميع الحقوق محفوظة &copy; {new Date().getFullYear()} - {clinicInfo?.name || 'عيادة الأسنان'}
      </div>
    </footer>
  );
}

