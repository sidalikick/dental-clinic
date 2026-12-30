import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Users,
  Search,
  UserPlus,
  Phone,
  MessageCircle,
  Calendar,
  FileText,
  Edit3,
  Trash2,
  X,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useClinic } from '../context/ClinicContext';
import {
  getPatients,
  getPatientAppointments,
  createPatient,
  updatePatient,
  deletePatient
} from '../utils/api';

const EMPTY_FORM = { name: '', phone: '', age: '', notes: '' };

const getTelUrl = (phone = '') => `tel:${String(phone).replace(/[\s-]/g, '')}`;

const getWhatsAppUrl = (phone = '', patientName = '', clinicName = 'عيادة الأسنان') => {
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = `213${digits.slice(1)}`;
  else if (!digits.startsWith('213') && digits.length === 9) digits = `213${digits}`;

  const text = `مرحباً ${patientName}، نتواصل معكم من ${clinicName}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

export default function Patients() {
  const navigate = useNavigate();
  const { clinicInfo } = useClinic();
  const clinicName = clinicInfo?.name || 'عيادة الأسنان';
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all'); // 'all' | 'online' | 'reception'
  const [toast, setToast] = useState({ text: '', type: '' });

  // Add / Edit modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // History modal
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const showToast = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast({ text: '', type: '' }), 3200);
  };

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const data = await getPatients();
      setPatients(Array.isArray(data) ? data : []);
    } catch {
      showToast('تعذّر تحميل قائمة الزبائن', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleBack = () => {
    const role = localStorage.getItem('role');
    if (role === 'doctor') navigate('/doctor/dashboard');
    else navigate('/reception/dashboard');
  };

  const filteredPatients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return patients.filter((p) => {
      const matchSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'online' && p.registrationSource === 'online') ||
        (sourceFilter === 'reception' && p.registrationSource !== 'online');
      if (!matchSource) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q)
      );
    });
  }, [patients, searchTerm, sourceFilter]);

  const stats = useMemo(() => {
    const total = patients.length;
    const online = patients.filter((p) => p.registrationSource === 'online').length;
    const visits = patients.reduce((sum, p) => sum + Number(p.visitsCount || 0), 0);
    return { total, online, visits };
  }, [patients]);

  const openAddModal = () => {
    setEditingPatient(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setFormData({
      name: patient.name || '',
      phone: patient.phone || '',
      age: patient.age || '',
      notes: patient.notes || ''
    });
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSavePatient = async (e) => {
    e.preventDefault();
    setFormError('');

    const cleanName = formData.name.trim();
    const cleanPhone = formData.phone.replace(/[\s-]/g, '');
    if (cleanName.length < 2) {
      setFormError('يرجى إدخال اسم الزبون بشكل صحيح.');
      return;
    }
    if (cleanPhone.length < 8) {
      setFormError('يرجى إدخال رقم هاتف صحيح.');
      return;
    }

    setSaving(true);
    try {
      if (editingPatient) {
        await updatePatient(editingPatient.id, {
          ...formData,
          name: cleanName,
          phone: cleanPhone
        });
        showToast('تم تحديث بيانات الزبون بنجاح');
      } else {
        await createPatient({
          ...formData,
          name: cleanName,
          phone: cleanPhone,
          registrationSource: 'reception'
        });
        showToast('تمت إضافة الزبون إلى القائمة بنجاح');
      }
      setIsFormOpen(false);
      await fetchPatients();
    } catch (err) {
      setFormError(err.message || 'حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (patient) => {
    const ok = window.confirm(
      `هل أنت متأكد من حذف "${patient.name}"؟ سيؤدي ذلك أيضاً إلى حذف سجل مواعيده.`
    );
    if (!ok) return;
    try {
      await deletePatient(patient.id);
      setPatients((prev) => prev.filter((p) => p.id !== patient.id));
      if (selectedPatient?.id === patient.id) setSelectedPatient(null);
      showToast('تم حذف الزبون من القائمة');
    } catch (err) {
      showToast(err.message || 'تعذّر حذف الزبون', 'error');
    }
  };

  const openHistoryModal = async (patient) => {
    setSelectedPatient(patient);
    setHistory([]);
    setLoadingHistory(true);
    try {
      const apps = await getPatientAppointments(patient.id);
      setHistory(Array.isArray(apps) ? apps : []);
    } catch {
      showToast('تعذّر تحميل سجل الزيارات', 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleExportExcel = () => {
    const rows = filteredPatients.map((p) => ({
      'الاسم الكامل': p.name,
      'رقم الهاتف': p.phone,
      'العمر': p.age || '',
      'عدد الزيارات': p.visitsCount || 0,
      'آخر زيارة': p.lastVisitDate || '-',
      'مصدر التسجيل': p.registrationSource === 'online' ? 'أونلاين' : 'الاستقبال',
      'إجمالي المدفوع (د.ج)': Number(p.totalPaid || 0),
      'ملاحظات': p.notes || ''
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'الزبائن');
    XLSX.writeFile(wb, `patients_list_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="min-h-[100dvh] bg-[#F7F9FA] text-slate-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 transition"
              title="العودة"
            >
              <ArrowRight size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2 truncate">
                <Users size={20} className="text-teal-700 shrink-0" />
                <span className="truncate">قائمة الزبائن والمرضى</span>
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                جميع الزبائن محفوظون تلقائياً للرجوع إليهم في أي وقت
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredPatients.length === 0}
              className="flex-1 sm:flex-none h-10 px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <Download size={16} />
              تصدير Excel
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="flex-1 sm:flex-none h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition shadow-sm"
            >
              <UserPlus size={16} />
              إضافة زبون
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6 space-y-5">
        {/* Toast */}
        {toast.text && (
          <div
            role="status"
            className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border ${
              toast.type === 'error'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-teal-50 text-teal-800 border-teal-200'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            <span>{toast.text}</span>
          </div>
        )}

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-500">إجمالي الزبائن</p>
            <p className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-500">إجمالي الزيارات</p>
            <p className="text-xl sm:text-3xl font-extrabold text-teal-700 mt-1">{stats.visits}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-500">حجز أونلاين</p>
            <p className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1">{stats.online}</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم أو رقم الهاتف..."
              className="w-full h-11 pr-10 pl-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 outline-none text-sm sm:text-base transition"
            />
          </div>

          <div className="grid grid-cols-3 sm:flex gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'reception', label: 'الاستقبال' },
              { id: 'online', label: 'أونلاين' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  sourceFilter === tab.id
                    ? 'bg-white text-teal-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* List / Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 font-medium">
              جارٍ تحميل قائمة الزبائن...
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Users size={36} className="mx-auto text-slate-300" />
              <p className="font-bold text-slate-700">لا يوجد زبائن مطابقون للبحث</p>
              <p className="text-xs text-slate-500">
                يمكنك إضافة زبون جديد من زر "إضافة زبون" أو سيُحفظ تلقائياً عند أول حجز.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">الزبون</th>
                      <th className="px-5 py-3.5">رقم الهاتف</th>
                      <th className="px-5 py-3.5">العمر</th>
                      <th className="px-5 py-3.5">الزيارات</th>
                      <th className="px-5 py-3.5">آخر زيارة</th>
                      <th className="px-5 py-3.5">المصدر</th>
                      <th className="px-5 py-3.5 text-center">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredPatients.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-5 py-4">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          {p.notes && (
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{p.notes}</p>
                          )}
                        </td>
                        <td className="px-5 py-4 font-mono text-slate-700" dir="ltr">
                          <a href={getTelUrl(p.phone)} className="hover:text-teal-700">
                            {p.phone}
                          </a>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{p.age || '-'}</td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800">
                            {p.visitsCount || 0}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-600 text-xs" dir="ltr">
                          {p.lastVisitDate || '-'}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              p.registrationSource === 'online'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {p.registrationSource === 'online' ? 'أونلاين' : 'استقبال'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <a
                              href={getTelUrl(p.phone)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                              title="اتصال هاتفي"
                            >
                              <Phone size={15} />
                            </a>
                            <a
                              href={getWhatsAppUrl(p.phone, p.name, clinicName)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                              title="إرسال رسالة واتساب"
                            >
                              <MessageCircle size={15} />
                            </a>
                            <button
                              type="button"
                              onClick={() => openHistoryModal(p)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-50 text-teal-700 hover:bg-teal-100 inline-flex items-center gap-1 transition"
                            >
                              <FileText size={14} />
                              السجل
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                              title="تعديل"
                            >
                              <Edit3 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                              title="حذف"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredPatients.map((p) => (
                  <div key={p.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-base text-slate-900 truncate">{p.name}</h3>
                        <a
                          href={`tel:${p.phone}`}
                          dir="ltr"
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-teal-700 mt-0.5"
                        >
                          <Phone size={12} />
                          {p.phone}
                        </a>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.registrationSource === 'online'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.registrationSource === 'online' ? 'أونلاين' : 'استقبال'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>الزيارات: <strong className="text-slate-800">{p.visitsCount || 0}</strong></span>
                      {p.lastVisitDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {p.lastVisitDate}
                        </span>
                      )}
                      {p.age && <span>العمر: {p.age}</span>}
                    </div>

                    {p.notes && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                        {p.notes}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <a
                        href={getTelUrl(p.phone)}
                        className="h-9 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Phone size={14} />
                        اتصال
                      </a>
                      <a
                        href={getWhatsAppUrl(p.phone, p.name, clinicName)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle size={14} />
                        واتساب
                      </a>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openHistoryModal(p)}
                        className="flex-1 h-9 rounded-lg bg-teal-50 text-teal-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <FileText size={14} />
                        سجل الزيارات
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="h-9 px-3 rounded-lg border border-slate-200 text-slate-600 inline-flex items-center justify-center"
                        title="تعديل"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="h-9 px-3 rounded-lg border border-rose-200 text-rose-600 inline-flex items-center justify-center"
                        title="حذف"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {/* Add / Edit Patient Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-base sm:text-lg text-slate-900">
                {editingPatient ? 'تعديل بيانات الزبون' : 'إضافة زبون جديد'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSavePatient} className="p-5 space-y-4">
              {formError && (
                <div role="alert" className="text-xs sm:text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">الاسم الكامل *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: أحمد بن محمد"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">رقم الهاتف *</label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0550000000"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base text-right outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">العمر (اختياري)</label>
                  <input
                    type="text"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="مثال: 30 سنة"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-base outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">ملاحظات دائمة (حساسية، أمراض مزمنة...)</label>
                <textarea
                  rows="3"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="ملاحظات تهم الطبيب عند كل زيارة..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-600 text-sm font-bold hover:bg-slate-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 h-11 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold disabled:opacity-60"
                >
                  {saving ? 'جارٍ الحفظ...' : editingPatient ? 'حفظ التعديلات' : 'حفظ الزبون'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Patient Visit History Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-bold text-base sm:text-lg text-slate-900 truncate">
                  ملف الزبون: {selectedPatient.name}
                </h2>
                <p className="text-xs text-slate-500 font-mono" dir="ltr">
                  {selectedPatient.phone} {selectedPatient.age ? `· ${selectedPatient.age}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Quick Call & WhatsApp Bar */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={getTelUrl(selectedPatient.phone)}
                  className="h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <Phone size={15} />
                  اتصال هاتفي
                </a>
                <a
                  href={getWhatsAppUrl(selectedPatient.phone, selectedPatient.name, clinicName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle size={15} />
                  رسالة واتساب
                </a>
              </div>

              {selectedPatient.notes && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs sm:text-sm text-amber-900">
                  <strong className="block mb-0.5">ملاحظات دائمة:</strong>
                  {selectedPatient.notes}
                </div>
              )}

              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-800 inline-flex items-center gap-1.5">
                  <Clock size={16} className="text-teal-700" />
                  سجل الزيارات ({history.length})
                </h3>
                {Number(selectedPatient.totalPaid || 0) > 0 && (
                  <span className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1 rounded-full">
                    إجمالي المدفوع: {Number(selectedPatient.totalPaid).toLocaleString()} د.ج
                  </span>
                )}
              </div>

              {loadingHistory ? (
                <p className="text-center text-sm text-slate-500 py-8">جارٍ تحميل السجل...</p>
              ) : history.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
                  لا توجد زيارات مسجّلة لهذا الزبون بعد.
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((app) => (
                    <div key={app.id} className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/40">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900">{app.service}</span>
                        <span className="text-[11px] font-mono text-slate-500" dir="ltr">
                          {app.date} · {app.time}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                          {app.status}
                        </span>
                        {Number(app.treatmentPrice) > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800">
                            {Number(app.treatmentPrice).toLocaleString()} د.ج ({app.paymentStatus || 'غير مدفوع'})
                          </span>
                        )}
                      </div>
                      {app.notes && (
                        <p className="text-xs text-slate-700 bg-white rounded-lg p-2.5 border border-slate-100">
                          <strong>ملاحظات:</strong> {app.notes}
                        </p>
                      )}
                      {app.prescription && (
                        <p className="text-xs text-slate-700 bg-white rounded-lg p-2.5 border border-slate-100 whitespace-pre-wrap font-mono">
                          <strong>الوصفة:</strong> {app.prescription}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
