import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf';
import {
  Search,
  Download,
  CheckCircle,
  Clock,
  Calendar,
  AlertCircle,
  Users,
  Phone,
  MapPin,
  Printer,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useClinic } from '../context/ClinicContext';
import { findAppointmentByRef, findAppointmentsByPatient } from '../utils/api';

const STEPS = [
  { key: 'قيد المراجعة', label: 'إرسال الطلب' },
  { key: 'مؤكد', label: 'مؤكد' },
  { key: 'جاري الكشف', label: 'جاري الكشف' },
  { key: 'منجز', label: 'منجز' }
];

const getStepIndex = (status) => {
  if (status === 'منجز') return 3;
  if (status === 'جاري الكشف') return 2;
  if (status === 'مؤكد') return 1;
  return 0;
};

export default function PatientTracking() {
  const { refId } = useParams();
  const navigate = useNavigate();
  const { clinicInfo } = useClinic();

  const [searchQuery, setSearchQuery] = useState(refId || '');
  const [searchPhone, setSearchPhone] = useState('');
  const [activeTab, setActiveTab] = useState('ref');

  const [foundApp, setFoundApp] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    const clinicName = clinicInfo?.name || 'عيادة الأسنان';
    document.title = `${clinicName} - متابعة الحجز`;
  }, [clinicInfo?.name]);

  useEffect(() => {
    if (refId) {
      setSearchQuery(refId);
      handleSearchByRef(refId, true);
      const interval = setInterval(() => handleSearchByRef(refId, false), 30000);
      return () => clearInterval(interval);
    }
  }, [refId]);

  const saveRef = (id) => {
    try {
      if (id) localStorage.setItem('lastBookingRef', id);
    } catch {
      // ignore storage errors
    }
  };

  const handleSearchByRef = async (id, showSpinner = true) => {
    const trimmed = (id || '').trim().toUpperCase();
    if (!trimmed) return;
    if (showSpinner) setLoading(true);
    try {
      const app = await findAppointmentByRef(trimmed);
      if (app && app.id) {
        setFoundApp(app);
        setErrorMsg('');
        setLastUpdated(new Date());
        saveRef(app.id);
      } else {
        setFoundApp(null);
        setErrorMsg('لم يتم العثور على حجز بهذا الرقم المرجعي.');
      }
    } catch (err) {
      console.error('Error searching by ref:', err);
      setErrorMsg('تعذّر الاتصال بالخادم حالياً. حاول مرة أخرى.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const handleSearchByInfo = async () => {
    const cleanPhone = searchPhone.replace(/[\s-]/g, '');
    if (!searchQuery.trim() || !cleanPhone) {
      setErrorMsg('يرجى إدخال الاسم الكامل ورقم الهاتف.');
      return;
    }
    setLoading(true);
    try {
      const apps = await findAppointmentsByPatient(searchQuery.trim(), cleanPhone);
      if (Array.isArray(apps) && apps.length > 0) {
        setFoundApp(apps[0]);
        setErrorMsg('');
        setLastUpdated(new Date());
        saveRef(apps[0].id);
      } else {
        setFoundApp(null);
        setErrorMsg('لم يتم العثور على أية حجوزات مطابقة للاسم ورقم الهاتف.');
      }
    } catch (err) {
      console.error('Error searching by info:', err);
      setErrorMsg('حدث خطأ أثناء البحث. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const onSearch = (e) => {
    e.preventDefault();
    if (activeTab === 'ref') {
      const trimmed = searchQuery.trim().toUpperCase();
      if (trimmed !== '') {
        navigate(`/track/${trimmed}`);
        handleSearchByRef(trimmed, true);
      }
    } else {
      handleSearchByInfo();
    }
  };

  const downloadPDF = () => {
    if (!foundApp) return;

    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a5' });
    const clinicName = clinicInfo?.name || 'Dental Clinic';
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFillColor(14, 165, 233);
    doc.rect(0, 0, pageWidth, 35, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text(clinicName, pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(12);
    doc.text('Appointment Ticket', pageWidth / 2, 27, { align: 'center' });

    doc.setTextColor(100, 116, 139);
    doc.setFontSize(10);
    let y = 50;
    const rows = [
      ['Ref ID:', foundApp.id],
      ['Patient:', foundApp.patientName || ''],
      ['Phone:', foundApp.phone || ''],
      ['Date & Time:', `${foundApp.date} / ${foundApp.time}`],
      ['Service:', foundApp.service || '']
    ];
    for (const [label, value] of rows) {
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(10);
      doc.text(label, 15, y);
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(12);
      doc.text(String(value), 15, y + 6);
      y += 17;
    }

    y += 8;
    doc.setDrawColor(14, 165, 233);
    doc.setFillColor(240, 249, 255);
    doc.roundedRect(pageWidth / 2 - 30, y, 60, 34, 4, 4, 'FD');
    doc.setTextColor(3, 105, 161);
    doc.setFontSize(9);
    doc.text('Queue Number', pageWidth / 2, y + 10, { align: 'center' });
    doc.setFontSize(28);
    doc.setTextColor(2, 132, 199);
    doc.text(`#${foundApp.queueNumber || '0'}`, pageWidth / 2, y + 27, { align: 'center' });

    doc.save(`Appointment_${foundApp.id}.pdf`);
  };

  const getStatusColor = (status) => {
    if (status === 'مؤكد' || status === 'منجز') return 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20';
    if (status === 'ملغى') return 'text-rose-600 bg-rose-500/10 border-rose-500/20';
    if (status === 'جاري الكشف') return 'text-sky-600 bg-sky-500/10 border-sky-500/20';
    return 'text-amber-600 bg-amber-500/10 border-amber-500/20';
  };

  const currentStep = foundApp ? getStepIndex(foundApp.status) : 0;
  const cleanClinicPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  return (
    <div className="flex-1 flex flex-col bg-slate-50 relative min-h-[100dvh]">
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-10 w-full">
        <div className="text-center mb-6 sm:mb-8 print:hidden">
          <h2 className="text-2xl sm:text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary mb-2">
            متابعة حالة الحجز
          </h2>
          <p className="text-xs sm:text-base text-slate-500">
            استعلم عن حالة موعدك ودورك المباشر باستخدام الرقم المرجعي أو بياناتك الشخصية
          </p>
        </div>

        {/* Search Box */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 mb-6 sm:mb-8 mx-auto max-w-2xl shadow-lg print:hidden">
          <div className="flex gap-2 mb-4 border-b border-slate-100 pb-2 overflow-x-auto">
            <button
              type="button"
              className={`pb-2 px-3 sm:px-4 text-sm sm:text-base whitespace-nowrap transition-colors font-bold ${
                activeTab === 'ref' ? 'text-primary border-b-2 border-primary' : 'text-slate-400 hover:text-slate-600'
              }`}
              onClick={() => { setActiveTab('ref'); setErrorMsg(''); }}
            >
              بالرقم المرجعي
            </button>
            <button
              type="button"
              className={`pb-2 px-3 sm:px-4 text-sm sm:text-base whitespace-nowrap transition-colors font-bold ${
                activeTab === 'info' ? 'text-primary border-b-2 border-primary' : 'text-slate-400 hover:text-slate-600'
              }`}
              onClick={() => { setActiveTab('info'); setErrorMsg(''); }}
            >
              بالاسم ورقم الهاتف
            </button>
          </div>

          <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-3">
            {activeTab === 'ref' ? (
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="مثال: REF-12345"
                dir="ltr"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base outline-none focus:border-primary focus:bg-white transition-all text-left font-mono"
              />
            ) : (
              <>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="الاسم الكامل"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base outline-none focus:border-primary focus:bg-white transition-all"
                />
                <input
                  type="tel"
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  placeholder="رقم الهاتف"
                  dir="ltr"
                  inputMode="tel"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base outline-none focus:border-primary focus:bg-white transition-all text-left"
                />
              </>
            )}
            <button
              type="submit"
              disabled={loading}
              className="bg-primary hover:bg-primary/90 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-all active:scale-95 shadow-md disabled:opacity-60"
            >
              {loading ? <RefreshCw size={20} className="animate-spin" /> : <Search size={20} />}
              <span className="sm:hidden">بحث</span>
            </button>
          </form>

          {errorMsg && (
            <div role="alert" className="mt-4 flex items-center gap-2 text-rose-600 text-xs sm:text-sm font-medium bg-rose-50 p-3 rounded-xl border border-rose-100">
              <AlertCircle size={18} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Loading Skeleton */}
        {loading && !foundApp && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4 animate-pulse print:hidden">
            <div className="h-6 bg-slate-200 rounded w-1/3"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-14 bg-slate-100 rounded-xl"></div>
              <div className="h-14 bg-slate-100 rounded-xl"></div>
            </div>
            <div className="h-32 bg-slate-100 rounded-2xl"></div>
          </div>
        )}

        {/* Results Area */}
        {foundApp && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-5 sm:p-8 shadow-xl border border-slate-100 print:shadow-none print:border-slate-300"
          >
            {/* Status Stepper (for non-cancelled appointments) */}
            {foundApp.status !== 'ملغى' && (
              <div className="mb-6 sm:mb-8 pb-5 border-b border-slate-100 print:hidden">
                <div className="grid grid-cols-4 gap-1 sm:gap-2">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentStep;
                    const active = idx === currentStep;
                    return (
                      <div key={step.key} className="flex flex-col items-center text-center gap-1.5">
                        <div
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                            active
                              ? 'bg-primary text-white border-primary ring-4 ring-primary/15'
                              : done
                              ? 'bg-emerald-500 text-white border-emerald-500'
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <span className={`text-[10px] sm:text-xs font-bold ${done ? 'text-slate-800' : 'text-slate-400'}`}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start gap-6 sm:gap-8">
              <div className="flex-1 w-full space-y-5 sm:space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">الرقم المرجعي</div>
                    <div className="text-xl sm:text-2xl font-bold font-mono text-slate-800 bg-slate-100 inline-block px-4 py-1 rounded-xl border border-slate-200" dir="ltr">
                      {foundApp.id}
                    </div>
                  </div>
                  <div className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border ${getStatusColor(foundApp.status)}`}>
                    {(foundApp.status === 'مؤكد' || foundApp.status === 'منجز') && <CheckCircle size={15} />}
                    {foundApp.status === 'قيد المراجعة' && <Clock size={15} />}
                    {foundApp.status}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                  <div>
                    <div className="text-xs font-bold text-slate-400 mb-0.5">اسم المريض</div>
                    <div className="font-bold text-base text-slate-800 break-words">{foundApp.patientName}</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 mb-0.5">رقم الهاتف</div>
                    <div className="font-bold text-base text-slate-800 text-right" dir="ltr">{foundApp.phone}</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 mb-0.5">الخدمة المطلوبة</div>
                    <div className="font-bold text-base text-slate-800">{foundApp.service}</div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-400 mb-0.5">تاريخ ووقت الموعد</div>
                    <div className="font-bold text-sm sm:text-base text-slate-800 inline-flex items-center gap-1.5">
                      <Calendar size={15} className="text-primary shrink-0" />
                      <span dir="ltr">{foundApp.date} | {foundApp.time}</span>
                    </div>
                  </div>
                </div>

                {foundApp.status !== 'منجز' && foundApp.status !== 'ملغى' && (
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
                    <div className="bg-gradient-to-r from-primary to-secondary px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-white">
                        <Users size={18} />
                        <span className="font-bold text-sm sm:text-base">حالة الطابور المباشرة</span>
                      </div>
                      <div className="flex items-center gap-2 print:hidden">
                        <button
                          type="button"
                          onClick={() => handleSearchByRef(foundApp.id, false)}
                          className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-full text-[11px] font-bold text-white transition-colors"
                        >
                          <RefreshCw size={12} />
                          تحديث
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-100">
                      <div className="p-4 sm:p-6 text-center flex flex-col items-center justify-center bg-slate-50/50">
                        <div className="text-slate-400 text-[10px] sm:text-xs font-bold mb-1">رقمك</div>
                        <div className="text-3xl sm:text-5xl font-black text-secondary">#{foundApp.queueNumber}</div>
                      </div>

                      <div className="p-4 sm:p-6 text-center flex flex-col items-center justify-center bg-white">
                        <div className="text-slate-400 text-[10px] sm:text-xs font-bold mb-1">الحالي</div>
                        <div className="text-3xl sm:text-5xl font-black text-primary">
                          {foundApp.currentActiveNumber ? `#${foundApp.currentActiveNumber}` : '--'}
                        </div>
                      </div>

                      <div className="p-4 sm:p-6 text-center flex flex-col items-center justify-center bg-slate-50/50">
                        <div className="text-slate-400 text-[10px] sm:text-xs font-bold mb-1">المتبقي</div>
                        <div className="text-3xl sm:text-5xl font-black text-amber-500">
                          {foundApp.status === 'جاري الكشف' ? '0' : foundApp.waitingCount}
                        </div>
                      </div>
                    </div>

                    {foundApp.status === 'جاري الكشف' && (
                      <div className="bg-emerald-500 text-white text-center py-2.5 font-bold text-sm animate-pulse">
                        تفضل بالدخول إلى الطبيب الآن
                      </div>
                    )}

                    {lastUpdated && (
                      <div className="text-center text-[11px] text-slate-400 py-2 bg-slate-50 border-t border-slate-100 print:hidden">
                        آخر تحديث: {lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} — يتحدّث تلقائياً كل 30 ثانية
                      </div>
                    )}
                  </div>
                )}

                {foundApp.notes && (
                  <div className="bg-sky-50 rounded-2xl p-4 border border-sky-100">
                    <div className="text-xs font-bold text-primary mb-1">ملاحظات الطبيب / الاستقبال</div>
                    <div className="text-sm text-slate-700 leading-relaxed">{foundApp.notes}</div>
                  </div>
                )}

                {/* Quick Contact Actions */}
                {(cleanClinicPhone || clinicInfo?.mapsLink) && (
                  <div className="flex flex-wrap gap-2.5 print:hidden">
                    {cleanClinicPhone && (
                      <a
                        href={`tel:${cleanClinicPhone}`}
                        className="flex-1 min-w-[140px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <Phone size={16} />
                        اتصال بالعيادة
                      </a>
                    )}
                    {clinicInfo?.mapsLink && (
                      <a
                        href={clinicInfo.mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-w-[140px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <MapPin size={16} />
                        موقع العيادة
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* QR & Ticket Download/Print */}
              <div className="w-full md:w-64 flex flex-col items-center border-t md:border-t-0 md:border-r border-slate-200 pt-6 md:pt-0 md:pr-8 shrink-0">
                <div className="text-slate-500 text-xs sm:text-sm font-medium mb-3 text-center">رمز الاستجابة السريعة لموعدك</div>
                <div className="bg-white p-3.5 rounded-2xl shadow-md border border-slate-100 mb-5">
                  <QRCodeSVG value={foundApp.id} size={145} level="H" fgColor="#1e293b" />
                </div>
                <div className="w-full space-y-2.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full bg-primary hover:bg-primary/90 text-white font-bold text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
                  >
                    <Printer size={18} />
                    طباعة / حفظ التذكرة (عربي)
                  </button>
                  <button
                    type="button"
                    onClick={downloadPDF}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Download size={16} />
                    تحميل PDF (إنجليزي)
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>

      <Footer />
    </div>
  );
}
