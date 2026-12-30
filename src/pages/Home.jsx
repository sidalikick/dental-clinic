import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Phone,
  MapPin,
  Search,
  ChevronLeft,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useClinic } from '../context/ClinicContext';
import { addAppointment, getServices, getBookingAvailability } from '../utils/api';

const QUICK_TIME_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

const DEFAULT_SERVICES = [
  { id: 'd1', name: 'كشف عام', price: 0 },
  { id: 'd2', name: 'تنظيف أسنان', price: 0 },
  { id: 'd3', name: 'تقويم أسنان', price: 0 },
  { id: 'd4', name: 'زراعة أسنان', price: 0 },
  { id: 'd5', name: 'تجميل وابتسامة', price: 0 }
];

const getLocalDateString = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export default function Home() {
  const navigate = useNavigate();
  const { clinicInfo } = useClinic();
  const todayStr = getLocalDateString(0);

  const [servicesList, setServicesList] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [availability, setAvailability] = useState(null);
  const [lastBookingRef, setLastBookingRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    patientName: '',
    phone: '',
    date: new Date().getHours() >= 21 ? getLocalDateString(1) : todayStr,
    time: '10:00',
    service: 'كشف عام'
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lastBookingRef');
      if (saved) setLastBookingRef(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    getServices()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setServicesList(data);
          setFormData((prev) => ({ ...prev, service: data[0].name }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingServices(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!formData.date) return;
    getBookingAvailability(formData.date)
      .then((data) => {
        if (active && data && typeof data.remaining === 'number') {
          setAvailability(data);
        } else if (active) {
          setAvailability(null);
        }
      })
      .catch(() => {
        if (active) setAvailability(null);
      });
    return () => { active = false; };
  }, [formData.date]);

  const handleChange = (e) => {
    setErrorMsg('');
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const displayedServices = servicesList.length > 0 ? servicesList : DEFAULT_SERVICES;
  const selectedService = displayedServices.find((s) => s.name === formData.service);
  const cleanClinicPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const name = formData.patientName.trim();
    if (name.length < 2) {
      setErrorMsg('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }

    const phone = formData.phone.replace(/[\s-]/g, '');
    if (!/^0[567]\d{8}$/.test(phone)) {
      setErrorMsg('يرجى إدخال رقم هاتف جزائري صحيح مكوّن من 10 أرقام (05 / 06 / 07).');
      return;
    }

    if (availability && availability.remaining <= 0) {
      setErrorMsg('المواعيد مكتملة لهذا اليوم. يرجى اختيار تاريخ آخر.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await addAppointment({
        ...formData,
        patientName: name,
        phone,
        bookingSource: 'online'
      });

      if (result.error || (result.message && !result.id)) {
        setErrorMsg(result.message || 'تعذّر إتمام الحجز حالياً. حاول مرة أخرى.');
        setIsSubmitting(false);
        return;
      }

      try {
        localStorage.setItem('lastBookingRef', result.id);
      } catch {
        // ignore storage errors
      }

      navigate(`/track/${result.id}`);
    } catch {
      setErrorMsg('تعذّر الاتصال بالخادم حالياً. تأكد من اتصالك بالإنترنت وحاول مجدداً.');
      setIsSubmitting(false);
    }
  };

  const scrollToBooking = () => {
    const el = document.getElementById('booking-card');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F9FA] text-slate-900 overflow-x-clip">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-12 sm:py-12 space-y-12 sm:space-y-20">
        {/* Saved Booking Notice */}
        {lastBookingRef && (
          <div className="bg-white border border-teal-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 size={18} className="text-teal-700 shrink-0" />
              <p className="text-xs sm:text-sm text-slate-700 truncate">
                حجزك الأخير:{' '}
                <strong className="font-mono text-slate-900" dir="ltr">{lastBookingRef}</strong>
              </p>
            </div>
            <Link
              to={`/track/${lastBookingRef}`}
              className="shrink-0 text-xs font-bold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
            >
              متابعة الدور
              <ChevronLeft size={14} />
            </Link>
          </div>
        )}

        {/* Hero & Booking Form */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Intro Column */}
          <div className="lg:col-span-6 lg:pt-8 space-y-5 text-center lg:text-right">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 leading-[1.25]">
              احجز موعدك في عيادة الأسنان بسهولة ووضوح
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto lg:mx-0">
              بدون إنشاء حساب أو انتظار طويل على الهاتف. أدخل بياناتك، اختر الوقت المناسب، وتابع دورك مباشرة من هاتفك.
            </p>

            {/* Calm Trust Points */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 text-xs sm:text-sm text-slate-600 font-medium">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={17} className="text-teal-700 shrink-0" />
                حجز مباشر ومؤكّد
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock size={17} className="text-teal-700 shrink-0" />
                متابعة فورية للدور
              </span>
              {clinicInfo?.workingHours && (
                <span className="inline-flex items-center gap-2">
                  <Calendar size={17} className="text-teal-700 shrink-0" />
                  <span dir="ltr">{clinicInfo.workingHours}</span>
                </span>
              )}
            </div>

            {clinicInfo?.doctorName && (
              <div className="hidden lg:block pt-6 mt-6 border-t border-slate-200/80 max-w-md">
                <p className="text-xs font-semibold text-slate-500 mb-1">بإشراف الطبيب</p>
                <p className="text-base font-bold text-slate-900">{clinicInfo.doctorName}</p>
                {clinicInfo?.specialty && (
                  <p className="text-sm text-slate-600 mt-0.5">{clinicInfo.specialty}</p>
                )}
              </div>
            )}
          </div>

          {/* Booking Card */}
          <div id="booking-card" className="lg:col-span-6 w-full max-w-lg mx-auto lg:mr-auto lg:ml-0 scroll-mt-20">
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
              <div className="mb-5 pb-4 border-b border-slate-100">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">حجز موعد جديد</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  املأ الحقول التالية وسنصدر لك رقماً مرجعياً فوراً
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium p-3 rounded-xl"
                >
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label htmlFor="patientName" className="block text-xs font-bold text-slate-700 mb-1.5">
                    الاسم الكامل
                  </label>
                  <input
                    id="patientName"
                    name="patientName"
                    type="text"
                    required
                    value={formData.patientName}
                    onChange={handleChange}
                    placeholder="مثال: محمد بن علي"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label htmlFor="phone" className="block text-xs font-bold text-slate-700 mb-1.5">
                    رقم الهاتف
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    required
                    dir="ltr"
                    inputMode="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="0550 00 00 00"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base text-right placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                  />
                </div>

                {/* Date */}
                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <label htmlFor="date" className="block text-xs font-bold text-slate-700">
                      تاريخ الموعد
                    </label>
                    {availability && (
                      <span
                        className={`text-xs font-semibold ${
                          availability.remaining > 0 ? 'text-teal-700' : 'text-rose-600'
                        }`}
                      >
                        {availability.remaining > 0
                          ? `متبقي ${availability.remaining} موعد`
                          : 'لا توجد أماكن متاحة'}
                      </span>
                    )}
                  </div>
                  <input
                    id="date"
                    name="date"
                    type="date"
                    required
                    min={todayStr}
                    value={formData.date}
                    onChange={handleChange}
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                  />
                </div>

                {/* Time Slots */}
                <div>
                  <label htmlFor="time" className="block text-xs font-bold text-slate-700 mb-1.5">
                    الوقت المفضل
                  </label>
                  <div className="grid grid-cols-3 gap-2 mb-2.5">
                    {QUICK_TIME_SLOTS.map((slot) => {
                      const active = formData.time === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, time: slot }))}
                          className={`h-10 rounded-xl text-sm font-semibold border transition ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="time"
                    name="time"
                    type="time"
                    required
                    value={formData.time}
                    onChange={handleChange}
                    className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-base outline-none focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10 transition"
                  />
                </div>

                {/* Service */}
                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <label htmlFor="service" className="block text-xs font-bold text-slate-700">
                      نوع الخدمة
                    </label>
                    {selectedService && Number(selectedService.price) > 0 && (
                      <span className="text-xs font-semibold text-teal-700">
                        {Number(selectedService.price).toLocaleString()} د.ج
                      </span>
                    )}
                  </div>
                  <select
                    id="service"
                    name="service"
                    value={formData.service}
                    onChange={handleChange}
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                  >
                    {displayedServices.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || (availability && availability.remaining <= 0)}
                  className="w-full h-12 mt-1 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-base font-bold flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60 shadow-sm"
                >
                  {isSubmitting ? (
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      تأكيد الحجز
                      <ChevronLeft size={18} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">خدمات العيادة</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                اختر الخدمة لتحديدها مباشرة في نموذج الحجز
              </p>
            </div>
          </div>

          {loadingServices ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-white rounded-2xl border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayedServices.map((s) => {
                const isSelected = formData.service === s.name;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, service: s.name }));
                      scrollToBooking();
                    }}
                    className={`w-full px-4 py-4 rounded-2xl border text-right flex items-center justify-between gap-3 transition ${
                      isSelected
                        ? 'bg-teal-50 border-teal-600 text-teal-900'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span className="font-bold text-sm sm:text-base">{s.name}</span>
                    {Number(s.price) > 0 ? (
                      <span className="text-xs font-semibold text-slate-500 shrink-0">
                        {Number(s.price).toLocaleString()} د.ج
                      </span>
                    ) : (
                      <ChevronLeft size={16} className="text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Clinic Contact Section */}
        {(clinicInfo?.address || clinicInfo?.phone || clinicInfo?.workingHours) && (
          <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {clinicInfo?.name || 'زيارة العيادة'}
              </h2>
              {clinicInfo?.doctorName && (
                <p className="text-sm font-medium text-teal-700">{clinicInfo.doctorName}</p>
              )}
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs sm:text-sm text-slate-600">
                {clinicInfo?.workingHours && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={15} className="text-teal-700 shrink-0" />
                    <span dir="ltr">{clinicInfo.workingHours}</span>
                  </span>
                )}
                {clinicInfo?.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} className="text-teal-700 shrink-0" />
                    {clinicInfo.address}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
              {cleanClinicPhone && (
                <a
                  href={`tel:${cleanClinicPhone}`}
                  className="h-11 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <Phone size={16} />
                  <span dir="ltr">{clinicInfo.phone}</span>
                </a>
              )}
              {clinicInfo?.mapsLink && (
                <a
                  href={clinicInfo.mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <MapPin size={16} />
                  الخريطة
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          </section>
        )}
      </main>

      <Footer />

      {/* Mobile Bottom Dock */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 h-16 grid grid-cols-3 items-center">
        <button
          type="button"
          onClick={scrollToBooking}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-teal-700"
        >
          <Calendar size={20} />
          <span>حجز موعد</span>
        </button>
        <Link
          to={lastBookingRef ? `/track/${lastBookingRef}` : '/track'}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-slate-600"
        >
          <Search size={20} />
          <span>متابعة الحجز</span>
        </Link>
        {cleanClinicPhone ? (
          <a
            href={`tel:${cleanClinicPhone}`}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-slate-600"
          >
            <Phone size={20} />
            <span>اتصل بنا</span>
          </a>
        ) : (
          <Link
            to="/reception"
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-slate-600"
          >
            <Clock size={20} />
            <span>الاستقبال</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
