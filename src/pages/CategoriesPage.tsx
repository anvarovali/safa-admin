import { AnimatePresence, motion } from 'framer-motion';
import { Edit2, FolderOpen, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import CategoryForm from '../components/CategoryForm';
import DeleteConfirmationModal from '../components/DeleteConfirmationModal';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../hooks/useCategories';

const CategoriesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('categories', 'manage');
  const { categories, loading, error, upsertCategory, deleteCategory } = useCategories();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryToDelete, setCategoryToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEdit = (category: any) => {
    setEditingCategory(category);
    setIsFormOpen(true);
  };

  const handleAdd = () => {
    setEditingCategory(null);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (category: any) => {
    setCategoryToDelete(category);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setIsDeleting(true);
    await deleteCategory(categoryToDelete.id);
    setIsDeleting(false);
    setCategoryToDelete(null);
  };

  const filteredCategories = categories.filter(cat =>
    cat.names.en.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cat.names.uz.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <FolderOpen className="w-8 h-8 text-indigo-500" />
              Categories
            </h1>
            <p className="text-white/40 mt-1">Manage content categories and translations</p>
          </div>
          {canManage && (
            <button
              onClick={handleAdd}
              className="flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
            >
              <Plus className="w-5 h-5" />
              Add Category
            </button>
          )}
        </div>

        {/* Search and Filters */}
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-indigo-500 transition-colors" />
          <input
            type="text"
            placeholder="Search categories (EN or UZ)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
          />
        </div>

        {/* Content Table */}
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 text-white/40">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
              <p>Loading categories...</p>
            </div>
          ) : error ? (
            <div className="p-20 text-center text-red-400">
              <p>Error loading categories: {error}</p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-20 text-center text-white/20">
              <p>No categories found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Order</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">English Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider">Uzbek Name</th>
                    <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <AnimatePresence mode="popLayout">
                    {filteredCategories.map((category) => (
                      <motion.tr
                        key={category.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-white/5 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <span className="bg-white/5 border border-white/10 px-2 py-1 rounded text-xs text-white/60">
                            #{category.sort_order}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-white">{category.names.en}</td>
                        <td className="px-6 py-4 font-medium text-white/80">{category.names.uz}</td>
                        <td className="px-6 py-4 text-right">
                          {canManage && (
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleEdit(category)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-indigo-400 transition-colors"
                                title="Edit"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(category)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-red-400 transition-colors"
                                title="Delete"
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

      <CategoryForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        category={editingCategory}
        onSave={upsertCategory}
      />

      <DeleteConfirmationModal
        isOpen={!!categoryToDelete}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
        title="Delete Category"
        message={`Are you sure you want to delete "${categoryToDelete?.names?.en}"? This will permanently delete all subcategories and workflows in this category. This action cannot be undone.`}
      />
    </Layout>
  );
};

export default CategoriesPage;
