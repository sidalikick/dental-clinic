import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf';
import {
  Search,
  Download,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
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
  { key: 'قيد المراجعة', label: 'إرسال' },
  { key: 'مؤكد', label: 'مؤكد' },
  { key: 'جاري الكشف', label: 'بالكشف' },
  { key: 'منجز', label: 'منجز' }
];

const getStepIndex = (status) => {
  if (status === 'منجز') return 3;
  if (status === 'جاري الكشف') return 2;
  if (status === 'مؤكد') return 1;
  return 0;
};

const getStatusBadge = (status) => {
  if (status === 'مؤكد' || status === 'منجز') return 'bg-teal-50 text-teal-800 border-teal-200';
  if (status === 'جاري الكشف') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (status === 'ملغى') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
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
    const clinicName = clinicInfo?.name || 'عيادة طب الأسنان';
    document.title = `${clinicName} — متابعة الحجز`;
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
    } catch {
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
        setErrorMsg('لم يتم العثور على حجز مطابق للاسم ورقم الهاتف.');
      }
    } catch {
      setErrorMsg('تعذّر الاتصال بالخادم حالياً. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const onSearch = (e) => {
    e.preventDefault();
    if (activeTab === 'ref') {
      const trimmed = searchQuery.trim().toUpperCase();
      if (trimmed) {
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

    doc.setFillColor(15, 118, 110);
    doc.rect(0, 0, pageWidth, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(clinicName, pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(11);
    doc.text('Appointment Ticket', pageWidth / 2, 26, { align: 'center' });

    let y = 48;
    const rows = [
      ['Ref ID', foundApp.id],
      ['Patient', foundApp.patientName || ''],
      ['Phone', foundApp.phone || ''],
      ['Date & Time', `${foundApp.date} / ${foundApp.time}`],
      ['Service', foundApp.service || '']
    ];
    for (const [label, value] of rows) {
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(9);
      doc.text(label, 15, y);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(12);
      doc.text(String(value), 15, y + 6);
      y += 17;
    }

    y += 8;
    doc.setDrawColor(15, 118, 110);
    doc.setFillColor(240, 253, 250);
    doc.roundedRect(pageWidth / 2 - 30, y, 60, 34, 4, 4, 'FD');
    doc.setTextColor(15, 118, 110);
    doc.setFontSize(9);
    doc.text('Queue Number', pageWidth / 2, y + 10, { align: 'center' });
    doc.setFontSize(28);
    doc.text(`#${foundApp.queueNumber || '0'}`, pageWidth / 2, y + 27, { align: 'center' });

    doc.save(`Appointment_${foundApp.id}.pdf`);
  };

  const currentStep = foundApp ? getStepIndex(foundApp.status) : 0;
  const cleanClinicPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F9FA] text-slate-900">
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12 sm:py-12 space-y-6">
        <div className="text-center space-y-1.5 print:hidden">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            متابعة حالة الحجز
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            ابحث بالرقم المرجعي أو بالاسم ورقم الهاتف لمعرفة دورك المباشر
          </p>
        </div>

        {/* Search Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 max-w-2xl mx-auto shadow-sm print:hidden">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-4">
            <button
              type="button"
              onClick={() => { setActiveTab('ref'); setErrorMsg(''); }}
              className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                activeTab === 'ref'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              بالرقم المرجعي
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('info'); setErrorMsg(''); }}
              className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                activeTab === 'info'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              بالاسم والهاتف
            </button>
          </div>

          <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-2.5">
            {activeTab === 'ref' ? (
              <input
                type="text"
                dir="ltr"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="REF-12345"
                className="flex-1 h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-mono text-left placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
              />
            ) : (
              <>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="الاسم الكامل"
                  className="flex-1 h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                />
                <input
                  type="tel"
                  dir="ltr"
                  inputMode="tel"
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  placeholder="0550 00 00 00"
                  className="flex-1 h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base text-left placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                />
              </>
            )}
            <button
              type="submit"
              disabled={loading}
              className="h-12 px-6 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60 shrink-0"
            >
              {loading ? <RefreshCw size={18} className="animate-spin" /> : <Search size={18} />}
              <span>بحث</span>
            </button>
          </form>

          {errorMsg && (
            <div role="alert" className="mt-3 flex items-center gap-2 text-rose-700 text-xs sm:text-sm font-medium bg-rose-50 border border-rose-200 p-3 rounded-xl">
              <AlertCircle size={17} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && !foundApp && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 animate-pulse print:hidden">
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-24 bg-slate-100 rounded-xl" />
            <div className="h-20 bg-slate-100 rounded-xl" />
          </div>
        )}

        {/* Ticket Result */}
        {foundApp && (
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl overflow-hidden shadow-[0_8px_30px_rgba(15,23,42,0.06)] print:shadow-none">
            {/* Ticket Top Bar */}
            <div className="px-5 sm:px-7 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-slate-400">الرقم المرجعي</p>
                <p className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900" dir="ltr">
                  {foundApp.id}
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${getStatusBadge(foundApp.status)}`}>
                {(foundApp.status === 'مؤكد' || foundApp.status === 'منجز') && <CheckCircle2 size={14} />}
                {foundApp.status === 'قيد المراجعة' && <Clock size={14} />}
                {foundApp.status}
              </span>
            </div>

            {/* Progress Stepper */}
            {foundApp.status !== 'ملغى' && (
              <div className="px-5 sm:px-7 py-4 bg-slate-50/70 border-b border-slate-100 print:hidden">
                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentStep;
                    const active = idx === currentStep;
                    return (
                      <div key={step.key} className="flex flex-col items-center gap-1.5 text-center">
                        <div
                          className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center border transition ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700 ring-4 ring-teal-700/15'
                              : done
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-slate-400 border-slate-300'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <span className={`text-[11px] font-semibold ${done ? 'text-slate-800' : 'text-slate-400'}`}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="p-5 sm:p-7 flex flex-col md:flex-row gap-7">
              <div className="flex-1 space-y-5">
                {/* Live Queue Numbers */}
                {foundApp.status !== 'منجز' && foundApp.status !== 'ملغى' && (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold">حالة الطابور الآن</span>
                      <button
                        type="button"
                        onClick={() => handleSearchByRef(foundApp.id, false)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-200 hover:text-white print:hidden"
                      >
                        <RefreshCw size={12} />
                        تحديث
                      </button>
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 bg-white">
                      <div className="py-5 px-2 text-center">
                        <p className="text-[11px] font-semibold text-slate-500 mb-1">رقمك</p>
                        <p className="text-3xl sm:text-4xl font-extrabold text-teal-700">
                          #{foundApp.queueNumber}
                        </p>
                      </div>
                      <div className="py-5 px-2 text-center">
                        <p className="text-[11px] font-semibold text-slate-500 mb-1">الحالي</p>
                        <p className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                          {foundApp.currentActiveNumber ? `#${foundApp.currentActiveNumber}` : '--'}
                        </p>
                      </div>
                      <div className="py-5 px-2 text-center">
                        <p className="text-[11px] font-semibold text-slate-500 mb-1">المتبقي</p>
                        <p className="text-3xl sm:text-4xl font-extrabold text-amber-600">
                          {foundApp.status === 'جاري الكشف' ? '0' : foundApp.waitingCount}
                        </p>
                      </div>
                    </div>
                    {foundApp.status === 'جاري الكشف' && (
                      <div className="bg-teal-700 text-white text-center py-2.5 text-sm font-bold">
                        تفضل بالدخول إلى غرفة الطبيب الآن
                      </div>
                    )}
                    {lastUpdated && (
                      <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-center text-[11px] text-slate-400 print:hidden">
                        آخر تحديث: {lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}
                  </div>
                )}

                {/* Patient Details */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="border-b border-slate-100 pb-3">
                    <dt className="text-xs font-semibold text-slate-400 mb-0.5">اسم المريض</dt>
                    <dd className="text-sm sm:text-base font-bold text-slate-900">{foundApp.patientName}</dd>
                  </div>
                  <div className="border-b border-slate-100 pb-3">
                    <dt className="text-xs font-semibold text-slate-400 mb-0.5">رقم الهاتف</dt>
                    <dd className="text-sm sm:text-base font-bold text-slate-900 text-right" dir="ltr">{foundApp.phone}</dd>
                  </div>
                  <div className="border-b border-slate-100 pb-3">
                    <dt className="text-xs font-semibold text-slate-400 mb-0.5">الخدمة</dt>
                    <dd className="text-sm sm:text-base font-bold text-slate-900">{foundApp.service}</dd>
                  </div>
                  <div className="border-b border-slate-100 pb-3">
                    <dt className="text-xs font-semibold text-slate-400 mb-0.5">الموعد</dt>
                    <dd className="text-sm sm:text-base font-bold text-slate-900 inline-flex items-center gap-1.5">
                      <Calendar size={15} className="text-teal-700 shrink-0" />
                      <span dir="ltr">{foundApp.date} · {foundApp.time}</span>
                    </dd>
                  </div>
                </dl>

                {foundApp.notes && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <p className="text-xs font-bold text-slate-500 mb-1">ملاحظات العيادة</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{foundApp.notes}</p>
                  </div>
                )}

                {(cleanClinicPhone || clinicInfo?.mapsLink) && (
                  <div className="flex flex-wrap gap-2.5 print:hidden">
                    {cleanClinicPhone && (
                      <a
                        href={`tel:${cleanClinicPhone}`}
                        className="flex-1 min-w-[140px] h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                      >
                        <Phone size={15} />
                        اتصال بالعيادة
                      </a>
                    )}
                    {clinicInfo?.mapsLink && (
                      <a
                        href={clinicInfo.mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-w-[140px] h-11 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                      >
                        <MapPin size={15} />
                        الموقع
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* QR Column */}
              <div className="w-full md:w-56 flex flex-col items-center justify-start border-t md:border-t-0 md:border-r border-slate-200 pt-6 md:pt-0 md:pr-7 shrink-0">
                <p className="text-xs font-semibold text-slate-500 mb-3 text-center">
                  رمز التذكرة السريع
                </p>
                <div className="p-3 bg-white border border-slate-200 rounded-2xl mb-4">
                  <QRCodeSVG value={foundApp.id} size={140} level="H" fgColor="#0f172a" />
                </div>
                <div className="w-full space-y-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                  >
                    <Printer size={16} />
                    طباعة التذكرة
                  </button>
                  <button
                    type="button"
                    onClick={downloadPDF}
                    className="w-full h-10 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-2 transition"
                  >
                    <Download size={14} />
                    تحميل PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
