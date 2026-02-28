import { AnimatePresence, motion } from 'framer-motion';
import { Edit2, Filter, ImageIcon, Layers, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import Layout from '../components/Layout';
import SubcategoryForm from '../components/SubcategoryForm';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../hooks/useCategories';
import { useSubcategories } from '../hooks/useSubcategories';

const SubcategoriesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('subcategories', 'manage');
  const { categories } = useCategories();
  const {
    subcategories,
    loading,
    error,
    upsertSubcategory,
    deleteSubcategory,
    fetchSubcategoryImages,
    uploadSubcategoryImages,
    deleteSubcategoryImage,
  } = useSubcategories();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [subcategoryToDelete, setSubcategoryToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEdit = (sub: any) => {
    setEditingSubcategory(sub);
    setIsFormOpen(true);
  };

  const handleAdd = () => {
    setEditingSubcategory(null);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (sub: any) => {
    setSubcategoryToDelete(sub);
  };

  const handleConfirmDelete = async () => {
    if (!subcategoryToDelete) return;
    setIsDeleting(true);
    await deleteSubcategory(subcategoryToDelete.id);
    setIsDeleting(false);
    setSubcategoryToDelete(null);
  };

  const filteredSubcategories = subcategories.filter(sub => {
    const matchesSearch = sub.names.en.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         sub.names.uz.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategoryId === 'all' || sub.category_id === selectedCategoryId;
    return matchesSearch && matchesCategory;
  });

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Layers className="w-8 h-8 text-purple-500" />
              Subcategories
            </h1>
            <p className="text-white/40 mt-1">Manage subcategories and their parent mappings</p>
          </div>
          {canManage && (
            <button
              onClick={handleAdd}
              className="flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-600 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-purple-500/20 active:scale-95"
            >
              <Plus className="w-5 h-5" />
              Add Subcategory
            </button>
          )}
        </div>

        {/* Filters Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-purple-500 transition-colors" />
            <input
              type="text"
              placeholder="Search subcategories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-10 text-white focus:outline-none focus:border-purple-500/50 appearance-none transition-all cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.names.en}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Content Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-purple-500" />
              <p>Loading subcategories...</p>
            </div>
          ) : error ? (
            <div className="p-20 text-center text-red-400">
              <p>Error loading subcategories: {error}</p>
            </div>
          ) : filteredSubcategories.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No subcategories found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Parent</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">English Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Uzbek Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Images</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {filteredSubcategories.map((sub) => (
                      <motion.tr
                        key={sub.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-1 rounded-full">
                            {categories.find(c => c.id === sub.category_id)?.names.en || 'Unknown'}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-white">{sub.names.en}</td>
                        <td className="px-6 py-4 font-medium text-white/80">{sub.names.uz}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                            (sub.image_count ?? 0) > 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}>
                            <ImageIcon className="w-3.5 h-3.5" />
                            {sub.image_count ?? 0}/5
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {canManage && (
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleEdit(sub)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-purple-400 transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(sub)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-red-400 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <SubcategoryForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        subcategory={editingSubcategory}
        categories={categories}
        onSave={upsertSubcategory}
        onUploadImages={uploadSubcategoryImages}
        onDeleteImage={deleteSubcategoryImage}
        onFetchImages={fetchSubcategoryImages}
      />

      <DeleteConfirmationModal
        isOpen={!!subcategoryToDelete}
        onClose={() => setSubcategoryToDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
        title="Delete Subcategory"
        message={`Are you sure you want to delete "${subcategoryToDelete?.names?.en}"? This will also delete all associated images. This action cannot be undone.`}
      />
    </Layout>
  );
};

export default SubcategoriesPage;
