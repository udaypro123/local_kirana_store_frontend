import { useState, useEffect } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import {
  createBusinessCategory,
  deleteBusinessCategory,
  listAllBusinessCategories,
  seedBusinessCategories,
  updateBusinessCategory
} from '@/features/admin/services/adminService';
import toast from 'react-hot-toast';
import {
  Plus, Edit2, Trash2, X, Save, Loader2,
  Calendar, ToggleLeft, ToggleRight
} from 'lucide-react';

export default function ManageCategories() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', nameHi: '', icon: 'Store', description: '', descriptionHi: '',
    hasAppointment: false, sortOrder: 0
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await listAllBusinessCategories();
      setCategories(res.data.data || []);
    } catch (err) {
      toast.error(translateText("Failed to load categories"));
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', nameHi: '', icon: 'Store', description: '', descriptionHi: '', hasAppointment: false, sortOrder: 0 });
    setShowModal(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name, nameHi: cat.nameHi || '', icon: cat.icon || 'Store',
      description: cat.description || '', descriptionHi: cat.descriptionHi || '',
      hasAppointment: cat.hasAppointment || false, sortOrder: cat.sortOrder || 0
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateBusinessCategory(editing._id, form);
        toast.success(translateText("Category updated"));
      } else {
        await createBusinessCategory(form);
        toast.success(translateText("Category created"));
      }
      setShowModal(false);
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to save category"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm(t('are_you_sure'))) return;
    try {
      await deleteBusinessCategory(id);
      toast.success(translateText("Category deleted"));
      fetchCategories();
    } catch (err) {
      toast.error(translateText("Failed to delete"));
    }
  };

  const toggleActive = async (cat) => {
    try {
      await updateBusinessCategory(cat._id, { isActive: !cat.isActive });
      fetchCategories();
    } catch (err) {
      toast.error(translateText("Failed to update"));
    }
  };

  const seedDefaults = async () => {
    try {
      const res = await seedBusinessCategories();
      toast.success(translateText(res.data.message));
      fetchCategories();
    } catch (err) {
      toast.error(translateText("Failed to seed"));
    }
  };

  const iconOptions = ['Store', 'ShoppingCart', 'Scissors', 'Heart', 'Smartphone', 'Shirt', 'UtensilsCrossed'];

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('manage_categories')}</h1>
        <div className="flex gap-2">
          {categories.length === 0 && (
            <button onClick={seedDefaults} className="btn-secondary text-sm">{translateText("Seed Defaults")}</button>
          )}
          <button onClick={openAdd} className="btn-primary flex items-center gap-1.5 text-sm">
            <Plus className="h-4 w-4" /> {t('add_category')}
          </button>
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-gray-500">{t('no_data')}</p>
          <button onClick={seedDefaults} className="btn-primary mt-3">{translateText("Load Default Categories")}</button>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-2 font-medium">#</th>
                <th className="text-left py-3 px-2 font-medium">{t('name')}</th>
                <th className="text-left py-3 px-2 font-medium">{translateText("Hindi")}</th>
                <th className="text-left py-3 px-2 font-medium">{translateText("Icon")}</th>
                <th className="text-center py-3 px-2 font-medium">{t('has_appointment')}</th>
                <th className="text-center py-3 px-2 font-medium">{t('active')}</th>
                <th className="text-center py-3 px-2 font-medium">{t('sort_order')}</th>
                <th className="text-right py-3 px-2 font-medium">{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, i) => (
                <tr key={cat._id} className="border-b border-gray-100 dark:border-gray-800 last:border-0">
                  <td className="py-3 px-2 text-gray-400">{i + 1}</td>
                  <td className="py-3 px-2 font-medium">{cat.name}</td>
                  <td className="py-3 px-2 text-gray-500">{cat.nameHi || '-'}</td>
                  <td className="py-3 px-2 text-gray-500">{cat.icon}</td>
                  <td className="py-3 px-2 text-center">
                    {cat.hasAppointment ? (
                      <span className="badge badge-blue text-xs">
                        <Calendar className="h-3 w-3 inline mr-0.5" />{translateText("Yes")}</span>
                    ) : '-'}
                  </td>
                  <td className="py-3 px-2 text-center">
                    <button onClick={() => toggleActive(cat)} className="text-gray-500 hover:text-primary-600">
                      {cat.isActive ? (
                        <ToggleRight className="h-5 w-5 text-green-500" />
                      ) : (
                        <ToggleLeft className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-2 text-center text-gray-400">{cat.sortOrder}</td>
                  <td className="py-3 px-2">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(cat)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(cat._id)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold">
                {editing ? t('edit_category') : t('add_category')}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t('category_name')}</label>
                  <input type="text" className="input-field" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('category_name_hi')}</label>
                  <input type="text" className="input-field" value={form.nameHi}
                    onChange={(e) => setForm({ ...form, nameHi: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{translateText("Icon")}</label>
                <div className="flex flex-wrap gap-2">
                  {iconOptions.map(icon => (
                    <button key={icon} type="button"
                      onClick={() => setForm({ ...form, icon })}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                        form.icon === icon ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-700'
                      }`}
                    >{icon}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{translateText("Description")}</label>
                  <input type="text" className="input-field" value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{translateText("Description (Hindi)")}</label>
                  <input type="text" className="input-field" value={form.descriptionHi}
                    onChange={(e) => setForm({ ...form, descriptionHi: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t('sort_order')}</label>
                  <input type="number" className="input-field" value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input type="checkbox" id="hasAppointment" className="rounded"
                    checked={form.hasAppointment}
                    onChange={(e) => setForm({ ...form, hasAppointment: e.target.checked })} />
                  <label htmlFor="hasAppointment" className="text-sm font-medium">{t('has_appointment')}</label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  {t('cancel')}
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-1.5">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
