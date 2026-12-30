import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, User, Phone, Stethoscope, ChevronLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { addAppointment } from '../utils/api';
import { getServices } from '../utils/api';

export default function Home() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [servicesList, setServicesList] = useState([]);
  const [formData, setFormData] = useState({
    patientName: '',
    phone: '',
    date: '',
    time: '10:00',
    service: 'كشف عام'
  });

  useEffect(() => {
    // Logic: If current time is >= 21:00, default date to tomorrow
    const now = new Date();
    const hours = now.getHours();
    let defaultDate = now.toISOString().split('T')[0];
    
    if (hours >= 21) {
      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      defaultDate = tomorrow.toISOString().split('T')[0];
    }
    
    setFormData(prev => ({ ...prev, date: defaultDate }));
  }, []);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const data = await getServices();
        if (data && data.length > 0) {
          setServicesList(data);
          setFormData(prev => ({ ...prev, service: data[0].name }));
        }
      } catch (err) {
        console.error('Error fetching services:', err);
      }
    };
    fetchServices();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Check max appointments limit for the selected date
      const maxRes = await fetch('/api/settings/max-appointments');
      const maxData = await maxRes.json();
      if (maxData && maxData.value) {
        const appsRes = await fetch('/api/appointments');
        const allApps = await appsRes.json();
        const dayCount = allApps.filter(a => a.date === formData.date && a.status !== 'ملغى').length;
        if (dayCount >= Number(maxData.value)) {
          alert('عذراً، تم الوصول للحد الأقصى للمواعيد في هذا اليوم. يرجى اختيار يوم آخر.');
          setIsSubmitting(false);
          return;
        }
      }

      const result = await addAppointment({ ...formData, bookingSource: 'online' });

      if (result.error || result.message) {
        alert(result.message || "حدث خطأ أثناء الحجز. حاول مرة أخرى.");
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      navigate(`/track/${result.id}`);
    } catch (err) {
      console.error("Error adding appointment:", err);
      alert("حدث خطأ أثناء الحجز. حاول مرة أخرى.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex-1 flex flex-col relative overflow-x-clip bg-slate-50">
      {/* Background decorations */}
      <div className="pointer-events-none absolute top-0 right-0 w-[340px] h-[340px] sm:w-[600px] sm:h-[600px] bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
      <div className="pointer-events-none absolute bottom-0 left-0 w-[260px] h-[260px] sm:w-[400px] sm:h-[400px] bg-secondary/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3"></div>

      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-8 sm:py-12 flex flex-col lg:flex-row items-center gap-6 sm:gap-8 lg:gap-12 z-10 w-full">
        
        {/* Right side - Hero Text */}
        <motion.div 
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex-1 w-full text-center lg:text-right"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary font-semibold text-xs sm:text-sm mb-3 sm:mb-6 border border-primary/15">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            عيادة رائدة في طب الأسنان
          </div>
          <h1 className="text-[28px] sm:text-5xl lg:text-6xl font-extrabold leading-[1.3] sm:leading-tight mb-3 sm:mb-6 text-slate-800">
            ابتسامة صحية، <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-secondary to-primary">
              لحياة أكثر إشراقاً
            </span>
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 mb-5 sm:mb-8 leading-relaxed max-w-md sm:max-w-lg mx-auto lg:mx-0">
            احجز موعدك الآن بكل سهولة دون الحاجة لإنشاء حساب، واحصل على رقم استمارة خاص بك لمتابعة دورك مباشرة.
          </p>
          
          <div className="grid grid-cols-2 gap-3 sm:gap-5 mb-2 sm:mb-8 max-w-sm sm:max-w-md mx-auto lg:mx-0 text-center text-xs sm:text-sm font-semibold text-slate-700">
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/70 shadow-sm p-3 sm:p-4 rounded-2xl flex items-center justify-center sm:flex-col gap-2.5 sm:gap-2">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                <Stethoscope size={18} className="sm:w-5 sm:h-5" />
              </div>
              <span className="whitespace-nowrap">أطباء مختصون</span>
            </div>
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/70 shadow-sm p-3 sm:p-4 rounded-2xl flex items-center justify-center sm:flex-col gap-2.5 sm:gap-2">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <Calendar size={18} className="sm:w-5 sm:h-5" />
              </div>
              <span className="whitespace-nowrap">مواعيد مرنة</span>
            </div>
          </div>
        </motion.div>

        {/* Left side - Booking Form */}
        <motion.div 
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="w-full max-w-md"
        >
          <div className="glass-premium rounded-3xl p-5 sm:p-8 relative overflow-hidden text-white border border-white/15 shadow-2xl">
            <div className="pointer-events-none absolute top-0 right-0 w-32 h-32 bg-primary/30 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2"></div>
            <div className="pointer-events-none absolute bottom-0 left-0 w-24 h-24 bg-secondary/20 blur-2xl rounded-full translate-y-1/2 -translate-x-1/2"></div>
            
            <div className="relative z-10 mb-5 sm:mb-6">
              <h2 className="text-xl sm:text-2xl font-bold mb-1">حجز موعد سريع</h2>
              <p className="text-slate-300 text-xs sm:text-sm">ادخل بياناتك فقط وسنصدر لك رقماً مرجعياً</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">الاسم الكامل</label>
                <div className="relative">
                  <User size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required type="text" name="patientName" value={formData.patientName} onChange={handleChange}
                    className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl pr-10 pl-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all placeholder:text-slate-500"
                    placeholder="محمد عبدالله..." />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">رقم الهاتف</label>
                <div className="relative">
                  <Phone size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required type="tel" name="phone" value={formData.phone} onChange={handleChange} dir="ltr"
                    className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl pr-10 pl-4 py-3 outline-none focus:border-primary text-right focus:ring-2 focus:ring-primary/30 transition-all placeholder:text-slate-500"
                    placeholder="05X XXX XXXX" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">الوقت المفضل</label>
                <input required type="time" name="time" value={formData.time} onChange={handleChange}
                  className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:dark]" />
              </div>
              
              <div className="w-full">
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">الخدمة المطلوبة</label>
                <select name="service" value={formData.service} onChange={handleChange}
                  className="w-full bg-slate-900/90 border border-slate-700 text-white text-base rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:dark]">
                  {servicesList.length > 0 ? (
                    servicesList.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))
                  ) : (
                    <>
                      <option value="كشف عام">كشف عام</option>
                      <option value="تنظيف أسنان">تنظيف أسنان</option>
                      <option value="تقويم أسنان">تقويم أسنان</option>
                      <option value="زراعة أسنان">زراعة أسنان</option>
                      <option value="تجميل وابتسامة">تجميل وابتسامة</option>
                    </>
                  )}
                </select>
              </div>

              <button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full mt-2 bg-gradient-to-r from-primary to-secondary hover:opacity-95 text-white text-base font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-primary/30 disabled:opacity-70"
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
      </main>
      
      <Footer />
    </div>
  );
}
