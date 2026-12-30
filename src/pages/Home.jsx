import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar,
  User,
  Phone,
  Stethoscope,
  ChevronLeft,
  Clock,
  AlertCircle,
  MapPin,
  Search,
  Sparkles,
  CheckCircle2,
  ExternalLink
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
  { id: 'd5', name: 'تجميل وابتسامة', price: 0 },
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [servicesList, setServicesList] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [availability, setAvailability] = useState(null);
  const [lastBookingRef, setLastBookingRef] = useState('');
  const todayStr = getLocalDateString(0);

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
    const fetchServices = async () => {
      try {
        const data = await getServices();
        if (active && Array.isArray(data) && data.length > 0) {
          setServicesList(data);
          setFormData(prev => ({ ...prev, service: data[0].name }));
        }
      } catch (err) {
        console.error('Error fetching services:', err);
      } finally {
        if (active) setLoadingServices(false);
      }
    };
    fetchServices();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!formData.date) return;
    getBookingAvailability(formData.date)
      .then(data => {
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
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const displayedServices = servicesList.length > 0 ? servicesList : DEFAULT_SERVICES;
  const selectedServiceObj = displayedServices.find(s => s.name === formData.service);
  const cleanClinicPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const normalizedName = formData.patientName.trim();
    if (normalizedName.length < 2) {
      setErrorMsg('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }

    const cleanPhone = formData.phone.replace(/[\s-]/g, '');
    if (!/^0[567]\d{8}$/.test(cleanPhone)) {
      setErrorMsg('يرجى إدخال رقم هاتف جزائري صحيح مكوّن من 10 أرقام (يبدأ بـ 05 أو 06 أو 07).');
      return;
    }

    if (availability && availability.remaining <= 0) {
      setErrorMsg('عذراً، تم الوصول للحد الأقصى للمواعيد في هذا اليوم. يرجى اختيار تاريخ آخر.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await addAppointment({
        ...formData,
        patientName: normalizedName,
        phone: cleanPhone,
        bookingSource: 'online'
      });

      if (result.error || (result.message && !result.id)) {
        setErrorMsg(result.message || 'حدث خطأ أثناء الحجز. حاول مرة أخرى.');
        setIsSubmitting(false);
        return;
      }

      try {
        localStorage.setItem('lastBookingRef', result.id);
      } catch {
        // ignore storage errors
      }

      setIsSubmitting(false);
      navigate(`/track/${result.id}`);
    } catch (err) {
      console.error('Error adding appointment:', err);
      setErrorMsg('تعذّر الاتصال بالخادم حالياً. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.');
      setIsSubmitting(false);
    }
  };

  const scrollToBooking = () => {
    const el = document.getElementById('booking-form');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-[100dvh] flex-1 flex flex-col relative overflow-x-clip bg-slate-50">
      {/* Background decorations */}
      <div className="pointer-events-none absolute top-0 right-0 w-[340px] h-[340px] sm:w-[600px] sm:h-[600px] bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
      <div className="pointer-events-none absolute bottom-0 left-0 w-[260px] h-[260px] sm:w-[400px] sm:h-[400px] bg-secondary/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3"></div>

      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-10 sm:py-10 z-10 w-full space-y-10 sm:space-y-16">
        {/* Resume last booking banner */}
        {lastBookingRef && (
          <div className="max-w-3xl mx-auto bg-white/90 backdrop-blur-md border border-primary/20 shadow-sm rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
              <span>
                لديك حجز محفوظ برقم{' '}
                <strong className="font-mono text-primary" dir="ltr">{lastBookingRef}</strong>
              </span>
            </div>
            <Link
              to={`/track/${lastBookingRef}`}
              className="text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1"
            >
              متابعة دورك الآن
              <ChevronLeft size={14} />
            </Link>
          </div>
        )}

        {/* Hero + Booking Grid */}
        <section className="flex flex-col lg:flex-row items-center gap-6 sm:gap-8 lg:gap-12">
          {/* Right side - Hero Text */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex-1 w-full text-center lg:text-right"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary font-semibold text-xs sm:text-sm mb-3 sm:mb-6 border border-primary/15">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              {clinicInfo?.specialty || 'عيادة رائدة في طب الأسنان'}
            </div>
            <h1 className="text-[28px] sm:text-5xl lg:text-6xl font-extrabold leading-[1.3] sm:leading-tight mb-3 sm:mb-6 text-slate-800">
              ابتسامة صحية، <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-secondary to-primary">
                لحياة أكثر إشراقاً
              </span>
            </h1>
            <p className="text-sm sm:text-lg text-slate-600 mb-5 sm:mb-8 leading-relaxed max-w-md sm:max-w-lg mx-auto lg:mx-0">
              احجز موعدك الآن بكل سهولة دون الحاجة لإنشاء حساب، واحصل على رقم استمارة خاص بك لمتابعة دورك مباشرة من هاتفك.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:gap-5 mb-2 sm:mb-6 max-w-sm sm:max-w-md mx-auto lg:mx-0 text-center text-xs sm:text-sm font-semibold text-slate-700">
              <div className="bg-white/85 backdrop-blur-md border border-slate-200/70 shadow-sm p-3 sm:p-4 rounded-2xl flex items-center justify-center sm:flex-col gap-2.5 sm:gap-2">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                  <Stethoscope size={18} className="sm:w-5 sm:h-5" />
                </div>
                <span className="whitespace-nowrap">أطباء مختصون</span>
              </div>
              <div className="bg-white/85 backdrop-blur-md border border-slate-200/70 shadow-sm p-3 sm:p-4 rounded-2xl flex items-center justify-center sm:flex-col gap-2.5 sm:gap-2">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <Calendar size={18} className="sm:w-5 sm:h-5" />
                </div>
                <span className="whitespace-nowrap">مواعيد مرنة</span>
              </div>
            </div>

            {clinicInfo?.doctorName && (
              <p className="hidden lg:block text-sm font-semibold text-slate-500 mt-4">
                بإشراف: <span className="text-slate-700">{clinicInfo.doctorName}</span>
              </p>
            )}
          </motion.div>

          {/* Left side - Booking Form */}
          <motion.div
            id="booking-form"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="w-full max-w-md scroll-mt-24"
          >
            <div className="glass-premium rounded-3xl p-5 sm:p-8 relative overflow-hidden text-white border border-white/15 shadow-2xl">
              <div className="pointer-events-none absolute top-0 right-0 w-32 h-32 bg-primary/30 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2"></div>
              <div className="pointer-events-none absolute bottom-0 left-0 w-24 h-24 bg-secondary/20 blur-2xl rounded-full translate-y-1/2 -translate-x-1/2"></div>

              <div className="relative z-10 mb-5">
                <h2 className="text-xl sm:text-2xl font-bold mb-1">حجز موعد سريع</h2>
                <p className="text-slate-300 text-xs sm:text-sm">ادخل بياناتك فقط وسنصدر لك رقماً مرجعياً</p>
              </div>

              {errorMsg && (
                <div role="alert" className="relative z-10 mb-4 flex items-start gap-2.5 bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs sm:text-sm p-3 rounded-xl">
                  <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-300" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">الاسم الكامل</label>
                  <div className="relative">
                    <User size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="text"
                      name="patientName"
                      value={formData.patientName}
                      onChange={handleChange}
                      className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl pr-10 pl-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all placeholder:text-slate-500"
                      placeholder="محمد عبدالله..."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">رقم الهاتف</label>
                  <div className="relative">
                    <Phone size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      dir="ltr"
                      inputMode="tel"
                      className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl pr-10 pl-4 py-3 outline-none focus:border-primary text-right focus:ring-2 focus:ring-primary/30 transition-all placeholder:text-slate-500"
                      placeholder="05X XXX XXXX"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <label className="block text-xs font-semibold text-slate-200">تاريخ الموعد</label>
                    {availability && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          availability.remaining > 0
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {availability.remaining > 0
                          ? `متاح: ${availability.remaining} موعد`
                          : 'مكتمل اليوم'}
                      </span>
                    )}
                  </div>
                  <input
                    required
                    type="date"
                    name="date"
                    min={todayStr}
                    value={formData.date}
                    onChange={handleChange}
                    className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">الوقت المفضل</label>
                  <div className="grid grid-cols-3 gap-2 mb-2.5">
                    {QUICK_TIME_SLOTS.map(slot => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, time: slot }))}
                        className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                          formData.time === slot
                            ? 'bg-primary text-white border-primary shadow-md shadow-primary/30'
                            : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <input
                    required
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleChange}
                    className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:dark]"
                  />
                </div>

                <div className="w-full">
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <label className="block text-xs font-semibold text-slate-200">الخدمة المطلوبة</label>
                    {selectedServiceObj && Number(selectedServiceObj.price) > 0 && (
                      <span className="text-[11px] font-bold text-primary-200 bg-primary/20 text-sky-200 px-2 py-0.5 rounded-full">
                        ابتداءً من {Number(selectedServiceObj.price).toLocaleString()} د.ج
                      </span>
                    )}
                  </div>
                  <select
                    name="service"
                    value={formData.service}
                    onChange={handleChange}
                    className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:dark]"
                  >
                    {displayedServices.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || (availability && availability.remaining <= 0)}
                  className="w-full mt-2 bg-gradient-to-r from-primary to-secondary hover:opacity-95 text-white text-base font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-primary/30 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <>
                      تأكيد الحجز
                      <ChevronLeft size={20} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        </section>

        {/* Services Showcase */}
        <section className="space-y-5">
          <div className="text-center max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full mb-2">
              <Sparkles size={14} />
              خدمات العيادة
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800">رعاية متكاملة لصحة أسنانك</h2>
          </div>

          {loadingServices ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="h-24 bg-white rounded-2xl border border-slate-100 animate-pulse p-4"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {displayedServices.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setFormData(prev => ({ ...prev, service: s.name }));
                    scrollToBooking();
                  }}
                  className="bg-white hover:bg-primary/5 border border-slate-200/80 hover:border-primary/40 rounded-2xl p-4 text-right transition-all shadow-sm flex flex-col justify-between gap-2 group"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Stethoscope size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-800">{s.name}</h3>
                    {Number(s.price) > 0 && (
                      <p className="text-xs text-slate-500 mt-0.5">{Number(s.price).toLocaleString()} د.ج</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Clinic Contact / Location Card */}
        {(clinicInfo?.address || clinicInfo?.phone || clinicInfo?.workingHours) && (
          <section className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-8 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            <div className="md:col-span-2 space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
                {clinicInfo?.name || 'عيادة الأسنان'}
              </h2>
              {clinicInfo?.doctorName && (
                <p className="text-sm font-semibold text-primary">{clinicInfo.doctorName}</p>
              )}
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm text-slate-600">
                {clinicInfo?.workingHours && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={16} className="text-primary shrink-0" />
                    <span dir="ltr">{clinicInfo.workingHours}</span>
                  </span>
                )}
                {clinicInfo?.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={16} className="text-primary shrink-0" />
                    {clinicInfo.address}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5">
              {cleanClinicPhone && (
                <a
                  href={`tel:${cleanClinicPhone}`}
                  className="bg-primary hover:bg-primary/90 text-white font-bold text-sm px-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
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
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm px-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  <MapPin size={16} />
                  الموقع على الخريطة
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          </section>
        )}
      </main>

      <Footer />

      {/* Mobile Bottom Quick Actions Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200 px-3 py-2 flex items-center justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        <button
          type="button"
          onClick={scrollToBooking}
          className="flex flex-col items-center gap-0.5 text-[11px] font-bold text-primary px-3 py-1"
        >
          <Calendar size={20} />
          احجز الآن
        </button>
        <Link
          to={lastBookingRef ? `/track/${lastBookingRef}` : '/track'}
          className="flex flex-col items-center gap-0.5 text-[11px] font-bold text-slate-600 px-3 py-1"
        >
          <Search size={20} />
          متابعة دوري
        </Link>
        {cleanClinicPhone ? (
          <a
            href={`tel:${cleanClinicPhone}`}
            className="flex flex-col items-center gap-0.5 text-[11px] font-bold text-emerald-600 px-3 py-1"
          >
            <Phone size={20} />
            اتصل بنا
          </a>
        ) : (
          <Link
            to="/reception"
            className="flex flex-col items-center gap-0.5 text-[11px] font-bold text-slate-600 px-3 py-1"
          >
            <Stethoscope size={20} />
            الاستقبال
          </Link>
        )}
      </nav>
    </div>
  );
}
