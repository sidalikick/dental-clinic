import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Phone,
  MapPin,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Stethoscope,
  Award,
  Instagram,
  Facebook,
  History
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useClinic } from '../context/ClinicContext';
import {
  addAppointment,
  getServices,
  getBookingAvailability,
  lookupPatientByPhone
} from '../utils/api';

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

  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const touchStartX = useRef(null);

  const [servicesList, setServicesList] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [availability, setAvailability] = useState(null);
  const [lastBookingRef, setLastBookingRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Returning customer phone lookup
  const [lookingUp, setLookingUp] = useState(false);
  const [returningData, setReturningData] = useState(null);
  const [showArchive, setShowArchive] = useState(false);

  const [formData, setFormData] = useState({
    patientName: '',
    phone: '',
    date: new Date().getHours() >= 21 ? getLocalDateString(1) : todayStr,
    time: '10:00',
    service: 'كشف عام'
  });

  const doctorDisplayName = clinicInfo?.doctorName || 'فريق طب الأسنان المختص';
  const doctorSpecialty = clinicInfo?.specialty || 'جراحة، تقويم، وتجميل الأسنان';
  const cleanClinicPhone = clinicInfo?.phone ? clinicInfo.phone.replace(/\s+/g, '') : '';

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const slides = [
    {
      id: 'services',
      image: '/images/slide-services.jpg',
      eyebrow: 'خدمات العيادة',
      title: 'رعاية متكاملة لصحة وجمال ابتسامتك',
      description: 'فحوصات شاملة، تنظيف وتبييض، علاج اللثة، تقويم وزراعة الأسنان بأحدث التجهيزات الطبية وتعقيم دقيق.',
      primaryLabel: 'استعرض الخدمات',
      primaryAction: () => scrollToSection('services-section'),
      secondaryLabel: 'احجز موعداً',
      secondaryAction: () => scrollToSection('booking-card')
    },
    {
      id: 'doctors',
      image: '/images/slide-doctors.jpg',
      eyebrow: 'الأطباء والفريق الطبي',
      title: doctorDisplayName,
      description: `${doctorSpecialty} — عناية هادئة وتشخيص واضح لكل حالة مع متابعة دقيقة قبل وبعد العلاج.`,
      primaryLabel: 'معلومات عن الطبيب',
      primaryAction: () => scrollToSection('doctor-section'),
      secondaryLabel: 'احجز استشارة',
      secondaryAction: () => scrollToSection('booking-card')
    },
    {
      id: 'contact',
      image: '/images/slide-contact.jpg',
      eyebrow: 'طرق التواصل والموقع',
      title: 'يسعدنا استقبالكم والتواصل معكم',
      description: `${clinicInfo?.workingHours ? `أوقات العمل: ${clinicInfo.workingHours}` : 'أوقات عمل مرنة طيلة الأسبوع'}${clinicInfo?.address ? ` · ${clinicInfo.address}` : ''}`,
      primaryLabel: cleanClinicPhone ? 'اتصل بالعيادة' : 'طرق التواصل',
      primaryAction: () => {
        if (cleanClinicPhone) {
          window.location.href = `tel:${cleanClinicPhone}`;
        } else {
          scrollToSection('contact-section');
        }
      },
      secondaryLabel: 'الموقع والخريطة',
      secondaryAction: () => scrollToSection('contact-section')
    }
  ];

  // Auto-advance slider
  useEffect(() => {
    if (sliderPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [sliderPaused, slides.length]);

  const nextSlide = () => setActiveSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    setSliderPaused(true);
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    // RTL friendly swipe: swipe left/right changes slide naturally
    if (Math.abs(diff) > 45) {
      if (diff > 0) prevSlide();
      else nextSlide();
    }
    touchStartX.current = null;
    setSliderPaused(false);
  };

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

  // Auto-lookup returning customer when entering phone number
  useEffect(() => {
    let active = true;
    const digits = formData.phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setReturningData(null);
      setShowArchive(false);
      setLookingUp(false);
      return;
    }

    setLookingUp(true);
    const timer = setTimeout(() => {
      lookupPatientByPhone(digits)
        .then((res) => {
          if (!active) return;
          if (res && res.found && res.patient) {
            setReturningData(res);
            setFormData((prev) => ({
              ...prev,
              patientName: res.patient.name || prev.patientName
            }));
          } else {
            setReturningData(null);
            setShowArchive(false);
          }
        })
        .catch(() => {
          if (active) setReturningData(null);
        })
        .finally(() => {
          if (active) setLookingUp(false);
        });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [formData.phone]);

  const handleChange = (e) => {
    setErrorMsg('');
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const displayedServices = servicesList.length > 0 ? servicesList : DEFAULT_SERVICES;
  const selectedService = displayedServices.find((s) => s.name === formData.service);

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

  const currentSlide = slides[activeSlide];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F9FA] text-slate-900 overflow-x-clip">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-12 sm:py-7 space-y-10 sm:space-y-16">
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

        {/* Hero Showcase Slider */}
        <section
          aria-label="عرض العيادة"
          onMouseEnter={() => setSliderPaused(true)}
          onMouseLeave={() => setSliderPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-slate-200/80 shadow-[0_12px_40px_rgba(15,23,42,0.08)]"
        >
          <div className="relative h-[380px] sm:h-[420px] lg:h-[460px] w-full">
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                aria-hidden={idx !== activeSlide}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  idx === activeSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-cover object-center"
                />
                {/* Clean readability scrim */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15 sm:bg-gradient-to-l sm:from-slate-950/85 sm:via-slate-950/50 sm:to-transparent" />
              </div>
            ))}

            {/* Foreground Slide Content */}
            <div className="relative z-20 h-full flex flex-col justify-end sm:justify-center p-5 sm:p-10 lg:p-14 max-w-2xl">
              <span className="text-xs font-bold text-teal-300 tracking-wide mb-2">
                {currentSlide.eyebrow}
              </span>
              <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-[1.28] mb-2.5 sm:mb-4">
                {currentSlide.title}
              </h1>
              <p className="text-xs sm:text-base text-slate-200 leading-relaxed mb-5 sm:mb-7 max-w-lg">
                {currentSlide.description}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={currentSlide.primaryAction}
                  className="h-11 px-5 sm:px-6 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-[0.98] shadow-sm"
                >
                  {currentSlide.primaryLabel}
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={currentSlide.secondaryAction}
                  className="h-11 px-5 sm:px-6 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/25 text-xs sm:text-sm font-bold inline-flex items-center justify-center transition active:scale-[0.98]"
                >
                  {currentSlide.secondaryLabel}
                </button>
              </div>
            </div>

            {/* Slide Controls */}
            <div className="absolute z-30 bottom-4 left-5 sm:bottom-6 sm:left-8 flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={slide.eyebrow}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeSlide
                        ? 'w-7 bg-teal-400'
                        : 'w-2 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="الشريحة السابقة"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition"
                >
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="الشريحة التالية"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition"
                >
                  <ChevronLeft size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Slide Quick Tabs Footer */}
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 bg-white border-t border-slate-200">
            {slides.map((slide, idx) => {
              const active = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  className={`py-3 px-2 text-center text-[11px] sm:text-sm font-bold transition border-b-2 ${
                    active
                      ? 'text-teal-700 border-teal-700 bg-teal-50/50'
                      : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {idx === 0 ? 'خدمات العيادة' : idx === 1 ? 'الأطباء' : 'التواصل'}
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Booking + Services Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Booking Form */}
          <div id="booking-card" className="lg:col-span-6 w-full scroll-mt-20">
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
              <div className="mb-5 pb-4 border-b border-slate-100">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">حجز موعد سريع</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  احجز مباشرة بدون حساب واحصل على رقم مرجعي لمتابعة دورك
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
                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <label htmlFor="phone" className="block text-xs font-bold text-slate-700">
                      رقم الهاتف
                    </label>
                    {lookingUp && (
                      <span className="text-[11px] font-semibold text-teal-700">
                        جارٍ البحث عن حسابك...
                      </span>
                    )}
                    {!lookingUp && returningData?.found && (
                      <span className="text-[11px] font-bold text-teal-700 inline-flex items-center gap-1">
                        <CheckCircle2 size={13} />
                        زبون مسجّل
                      </span>
                    )}
                  </div>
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
                  <p className="text-[11px] text-slate-500 mt-1">
                    إذا كنت مسجلاً مسبقاً سيظهر اسمك وأرشيف مواعيدك تلقائياً
                  </p>
                </div>

                {/* Returning Customer Card */}
                {returningData?.found && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-teal-900">
                        مرحباً بعودتك، {returningData.patient.name}
                      </p>
                      {returningData.archive?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowArchive((prev) => !prev)}
                          className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <History size={13} />
                          {showArchive ? 'إخفاء الأرشيف' : `الأرشيف (${returningData.archive.length})`}
                        </button>
                      )}
                    </div>

                    {returningData.activeAppointment && (
                      <div className="bg-white border border-teal-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-teal-700">لديك موعد حالي ({returningData.activeAppointment.status})</p>
                          <p className="text-xs font-bold text-slate-800 mt-0.5">
                            {returningData.activeAppointment.service} ·{' '}
                            <span dir="ltr" className="font-mono">{returningData.activeAppointment.date} {returningData.activeAppointment.time}</span>
                          </p>
                        </div>
                        <Link
                          to={`/track/${returningData.activeAppointment.id}`}
                          className="h-9 px-3.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1 transition shrink-0"
                        >
                          عرض الموعد
                          <ChevronLeft size={14} />
                        </Link>
                      </div>
                    )}

                    {showArchive && returningData.archive?.length > 0 && (
                      <div className="space-y-1.5 pt-1 max-h-48 overflow-y-auto">
                        {returningData.archive.map((item) => (
                          <Link
                            key={item.id}
                            to={`/track/${item.id}`}
                            className="bg-white hover:bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs transition"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800 block truncate">{item.service}</span>
                              <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                                {item.date} · {item.time}
                              </span>
                            </div>
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                              {item.status}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    <p className="text-[11px] text-teal-800/80">
                      أو أكمل بالأسفل لحجز موعد جديد مباشرة.
                    </p>
                  </div>
                )}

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

          {/* Services List Column */}
          <div id="services-section" className="lg:col-span-6 space-y-4 scroll-mt-20">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">خدمات العيادة</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                اضغط على أي خدمة لاختيارها مباشرة في نموذج الحجز
              </p>
            </div>

            {loadingServices ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-16 bg-white rounded-2xl border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {displayedServices.map((s) => {
                  const isSelected = formData.service === s.name;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, service: s.name }));
                        scrollToSection('booking-card');
                      }}
                      className={`w-full px-4 py-4 rounded-2xl border text-right flex items-center justify-between gap-3 transition ${
                        isSelected
                          ? 'bg-teal-50 border-teal-600 text-teal-900'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-teal-700 text-white' : 'bg-slate-100 text-teal-700'
                          }`}
                        >
                          <Stethoscope size={17} />
                        </span>
                        <span className="font-bold text-sm sm:text-base truncate">{s.name}</span>
                      </span>
                      {Number(s.price) > 0 ? (
                        <span className="text-xs sm:text-sm font-bold text-slate-600 shrink-0">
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
          </div>
        </section>

        {/* Doctor / Medical Team Section */}
        <section
          id="doctor-section"
          className="scroll-mt-20 bg-white border border-slate-200 rounded-2xl sm:rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
        >
          <div className="md:col-span-5 h-56 sm:h-64 md:h-auto bg-slate-100">
            <img
              src="/images/slide-doctors.jpg"
              alt={doctorDisplayName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-bold text-teal-700">معلومات عن الطبيب والفريق</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {doctorDisplayName}
              </h2>
              <p className="text-sm font-medium text-slate-500">{doctorSpecialty}</p>
            </div>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              نحرص في عيادتنا على تقديم خطة علاجية واضحة لكل مريض، مع احترام أعلى معايير التعقيم، وتوفير تجربة مريحة وهادئة لجميع الأعمار.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs sm:text-sm text-slate-700 font-medium">
              <div className="flex items-center gap-2">
                <Award size={17} className="text-teal-700 shrink-0" />
                تشخيص دقيق وخطة علاج واضحة
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-teal-700 shrink-0" />
                تعقيم حديث ومعايير سلامة عالية
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('booking-card')}
                className="h-11 px-6 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-2 transition"
              >
                احجز استشارة الآن
                <ChevronLeft size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Contact Methods Section */}
        <section id="contact-section" className="scroll-mt-20 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">طرق التواصل والموقع</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              تواصل معنا مباشرة لأي استفسار أو للوصول إلى موقع العيادة
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {/* Phone */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <Phone size={18} />
              </div>
              <p className="text-xs font-bold text-slate-400">الهاتف</p>
              {cleanClinicPhone ? (
                <a
                  href={`tel:${cleanClinicPhone}`}
                  dir="ltr"
                  className="block text-base font-extrabold text-slate-900 hover:text-teal-700 transition text-right"
                >
                  {clinicInfo.phone}
                </a>
              ) : (
                <p className="text-sm font-semibold text-slate-500">سيُضاف قريباً</p>
              )}
            </div>

            {/* Working Hours */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <Clock size={18} />
              </div>
              <p className="text-xs font-bold text-slate-400">أوقات العمل</p>
              <p className="text-base font-extrabold text-slate-900 text-right" dir="ltr">
                {clinicInfo?.workingHours || '09:00 - 17:00'}
              </p>
            </div>

            {/* Address / Map */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                <MapPin size={18} />
              </div>
              <p className="text-xs font-bold text-slate-400">العنوان</p>
              <p className="text-sm font-bold text-slate-900 leading-relaxed">
                {clinicInfo?.address || "Tizi N'bechar / Sétif, Algeria"}
              </p>
              <a
                href={
                  clinicInfo?.mapsLink && clinicInfo.mapsLink.startsWith('http')
                    ? clinicInfo.mapsLink
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        clinicInfo?.address || "Tizi N'bechar, Setif, Algeria"
                      )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline pt-1"
              >
                فتح الاتجاهات في خرائط Google
                <ExternalLink size={12} />
              </a>
            </div>
          </div>

          {/* Interactive Clinic Location Map */}
          {(() => {
            const rawLink = (clinicInfo?.mapsLink || '').trim();
            const fallbackQuery = (clinicInfo?.address || '').trim() || "Tizi N'bechar, Setif, Algeria";
            let embedQuery = fallbackQuery;

            if (rawLink) {
              const coordMatch = rawLink.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
              const qParamMatch = rawLink.match(/[?&](?:q|query)=([^&]+)/);
              if (coordMatch) {
                embedQuery = `${coordMatch[1]},${coordMatch[2]}`;
              } else if (qParamMatch) {
                embedQuery = decodeURIComponent(qParamMatch[1].replace(/\+/g, ' '));
              }
            }

            const isDirectEmbed = rawLink.includes('google.com/maps/embed');
            const mapSrc = isDirectEmbed
              ? rawLink
              : `https://maps.google.com/maps?q=${encodeURIComponent(embedQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
            const directionsHref = rawLink.startsWith('http')
              ? rawLink
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`;

            return (
              <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm">
                <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-slate-800">
                    <MapPin size={17} className="text-teal-700 shrink-0" />
                    <span className="font-bold text-sm">موقع العيادة على الخريطة</span>
                  </div>
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    احصل على الاتجاهات
                    <ExternalLink size={12} />
                  </a>
                </div>
                <div className="w-full h-64 sm:h-80 bg-slate-100 relative">
                  <iframe
                    title={`خريطة موقع ${clinicInfo?.name || 'العيادة'}`}
                    src={mapSrc}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </div>
              </div>
            );
          })()}

          {(clinicInfo?.facebook || clinicInfo?.instagram) && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {clinicInfo.facebook && (
                <a
                  href={clinicInfo.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center gap-2 transition"
                >
                  <Facebook size={15} className="text-teal-700" />
                  Facebook
                </a>
              )}
              {clinicInfo.instagram && (
                <a
                  href={clinicInfo.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center gap-2 transition"
                >
                  <Instagram size={15} className="text-teal-700" />
                  Instagram
                </a>
              )}
            </div>
          )}
        </section>
      </main>

      <Footer />

      {/* Mobile Bottom Dock */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 h-16 grid grid-cols-3 items-center">
        <button
          type="button"
          onClick={() => scrollToSection('booking-card')}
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
          <button
            type="button"
            onClick={() => scrollToSection('contact-section')}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-slate-600"
          >
            <Phone size={20} />
            <span>التواصل</span>
          </button>
        )}
      </nav>
    </div>
  );
}
