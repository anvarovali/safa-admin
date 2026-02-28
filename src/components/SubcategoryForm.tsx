import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ImagePlus, Loader2, Save, Trash2, Upload, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Category } from '../hooks/useCategories';
import {
  isValidImageSize,
  isValidImageType,
  Subcategory,
  SubcategoryImage,
} from '../hooks/useSubcategories';

interface SubcategoryFormProps {
  isOpen: boolean;
  subcategory: Subcategory | null;
  categories: Category[];
  onClose: () => void;
  onSave: (id: string | null, category_id: string, names: { en: string; uz: string }, sort_order: number) => Promise<any>;
  onUploadImages: (subcategoryId: string, files: File[]) => Promise<SubcategoryImage[]>;
  onDeleteImage: (imageId: string, storagePath: string) => Promise<void>;
  onFetchImages: (subcategoryId: string) => Promise<SubcategoryImage[]>;
}

const MAX_IMAGES = 5;

const SubcategoryForm: React.FC<SubcategoryFormProps> = ({
  isOpen,
  subcategory,
  categories,
  onClose,
  onSave,
  onUploadImages,
  onDeleteImage,
  onFetchImages,
}) => {
  const [categoryId, setCategoryId] = useState(subcategory?.category_id || (categories.length > 0 ? categories[0].id : ''));
  const [enName, setEnName] = useState(subcategory?.names.en || '');
  const [uzName, setUzName] = useState(subcategory?.names.uz || '');
  const [sortOrder, setSortOrder] = useState(subcategory?.sort_order || 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Image state
  const [images, setImages] = useState<SubcategoryImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [loadingImages, setLoadingImages] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageValidationFailed, setImageValidationFailed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load existing images when editing
  useEffect(() => {
    if (isOpen && subcategory?.id) {
      setLoadingImages(true);
      onFetchImages(subcategory.id)
        .then(setImages)
        .catch(() => setImageError('Failed to load images'))
        .finally(() => setLoadingImages(false));
    }
    if (isOpen && !subcategory) {
      setImages([]);
      setImageError(null);
      setImageValidationFailed(false);
    }
  }, [isOpen, subcategory?.id]);

  // Reset form state when modal opens
  useEffect(() => {
    if (isOpen) {
      setCategoryId(subcategory?.category_id || (categories.length > 0 ? categories[0].id : ''));
      setEnName(subcategory?.names.en || '');
      setUzName(subcategory?.names.uz || '');
      setSortOrder(subcategory?.sort_order || 0);
      setError(null);
      setImageError(null);
      setImageValidationFailed(false);
    }
  }, [isOpen]);

  const validateAndFilterFiles = (files: File[]): File[] => {
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      setImageError(`Maximum ${MAX_IMAGES} images allowed`);
      return [];
    }

    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of files) {
      if (!isValidImageType(file)) {
        errors.push(`${file.name}: Invalid type (use JPEG, PNG, or WebP)`);
        continue;
      }
      if (!isValidImageSize(file)) {
        errors.push(`${file.name}: Too large (max 10MB)`);
        continue;
      }
      if (valid.length < remaining) {
        valid.push(file);
      } else {
        errors.push(`${file.name}: Skipped (max ${MAX_IMAGES} images)`);
      }
    }

    if (errors.length > 0) {
      setImageError(errors.join('. '));
    } else {
      setImageError(null);
    }

    return valid;
  };

  const handleUploadFiles = async (subcategoryId: string, files: File[]) => {
    const valid = validateAndFilterFiles(files);
    if (valid.length === 0) return;

    setUploading(true);
    setImageError(null);
    try {
      const uploaded = await onUploadImages(subcategoryId, valid);
      setImages((prev) => [...prev, ...uploaded]);
      setImageValidationFailed(false);
    } catch (err: any) {
      setImageError(err.message || 'Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (subcategory?.id) {
      handleUploadFiles(subcategory.id, files);
    } else {
      // For new subcategory, we'll store files to upload after creation
      setPendingFiles((prev) => [...prev, ...validateAndFilterFiles(files)]);
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingPreviews, setPendingPreviews] = useState<string[]>([]);

  // Generate previews for pending files (create flow)
  useEffect(() => {
    if (pendingFiles.length === 0) {
      setPendingPreviews([]);
      return;
    }

    const urls: string[] = [];
    pendingFiles.forEach((file) => {
      urls.push(URL.createObjectURL(file));
    });
    setPendingPreviews(urls);

    return () => {
      urls.forEach(URL.revokeObjectURL);
    };
  }, [pendingFiles]);

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDeleteImage = async (image: SubcategoryImage) => {
    try {
      await onDeleteImage(image.id, image.storage_path);
      setImages((prev) => prev.filter((img) => img.id !== image.id));
    } catch (err: any) {
      setImageError(err.message || 'Failed to delete image');
    }
  };

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length === 0) return;

      if (subcategory?.id) {
        handleUploadFiles(subcategory.id, files);
      } else {
        const valid = validateAndFilterFiles(files);
        setPendingFiles((prev) => [...prev, ...valid]);
      }
    },
    [subcategory?.id, images.length]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      setError('Please select a category');
      return;
    }

    // For new subcategory, validate pending files exist
    const isCreate = !subcategory?.id;
    if (isCreate && pendingFiles.length === 0) {
      setImageValidationFailed(true);
      setImageError('At least 1 image is required');
      return;
    }

    // For edit, validate images exist
    if (!isCreate && images.length === 0) {
      setImageValidationFailed(true);
      setImageError('At least 1 image is required');
      return;
    }

    setLoading(true);
    setError(null);

    const result = await onSave(subcategory?.id || null, categoryId, { en: enName, uz: uzName }, sortOrder);

    if (result.success) {
      // If creating, upload pending files now
      if (isCreate && pendingFiles.length > 0 && result.subcategoryId) {
        setUploading(true);
        try {
          await onUploadImages(result.subcategoryId, pendingFiles);
          setPendingFiles([]);
        } catch (err: any) {
          setError(`Subcategory created but image upload failed: ${err.message}`);
          setLoading(false);
          setUploading(false);
          return;
        }
        setUploading(false);
      }
      onClose();
    } else {
      setError(result.error);
      setLoading(false);
    }
  };

  const totalImageCount = subcategory?.id ? images.length : pendingFiles.length;
  const canAddMore = totalImageCount < MAX_IMAGES;
  const isUploading = uploading || loading;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-2xl bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center p-6 border-b border-white/5">
              <h3 className="text-xl font-bold text-white">
                {subcategory ? 'Edit Subcategory' : 'New Subcategory'}
              </h3>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Parent Category</label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer"
                  >
                    <option value="" disabled className="bg-[#0f0f0f]">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id} className="bg-[#0f0f0f]">
                        {cat.names.en} / {cat.names.uz}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Name (English)</label>
                    <input
                      type="text"
                      required
                      value={enName}
                      onChange={(e) => setEnName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/10 focus:outline-none focus:border-indigo-500/50 transition-all"
                      placeholder="T-Shirts"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Name (Uzbek)</label>
                    <input
                      type="text"
                      required
                      value={uzName}
                      onChange={(e) => setUzName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/10 focus:outline-none focus:border-indigo-500/50 transition-all"
                      placeholder="Futbolkalar"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">Sort Order</label>
                  <input
                    type="number"
                    required
                    value={sortOrder}
                    onChange={(e) => setSortOrder(parseInt(e.target.value))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/10 focus:outline-none focus:border-indigo-500/50 transition-all"
                  />
                </div>
              </div>

              {/* Image Upload Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-white/50 uppercase tracking-wider ml-1">
                    Product Images
                  </label>
                  <span className={`text-xs ${totalImageCount > 0 ? 'text-emerald-400' : 'text-white/30'}`}>
                    {totalImageCount}/{MAX_IMAGES}
                  </span>
                </div>

                {/* Existing/Uploaded Images Preview */}
                {(images.length > 0 || pendingPreviews.length > 0) && (
                  <div className="flex flex-wrap gap-3">
                    {/* Edit mode: show uploaded images */}
                    {images.map((img, i) => (
                      <motion.div
                        key={img.id}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="relative group"
                      >
                        <img
                          src={img.url}
                          alt={`Product ${i + 1}`}
                          className="w-20 h-20 object-cover rounded-xl border border-white/10"
                        />
                        <span className="absolute bottom-1 left-1 bg-black/70 text-white/60 text-[10px] px-1.5 py-0.5 rounded">
                          {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteImage(img)}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <X className="w-3 h-3 text-white" />
                        </button>
                      </motion.div>
                    ))}

                    {/* Create mode: show pending file previews */}
                    {pendingPreviews.map((url, i) => (
                      <motion.div
                        key={`pending-${i}`}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="relative group"
                      >
                        <img
                          src={url}
                          alt={`Pending ${i + 1}`}
                          className="w-20 h-20 object-cover rounded-xl border border-white/10"
                        />
                        <span className="absolute bottom-1 left-1 bg-black/70 text-white/60 text-[10px] px-1.5 py-0.5 rounded">
                          {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePendingFile(i)}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <X className="w-3 h-3 text-white" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Loading images spinner */}
                {loadingImages && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-white/40" />
                    <span className="ml-2 text-sm text-white/40">Loading images...</span>
                  </div>
                )}

                {/* Drop zone */}
                {canAddMore && !loadingImages && (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                      isDragging
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : imageValidationFailed && totalImageCount === 0
                        ? 'border-red-500/50 bg-red-500/5 hover:border-red-400/70'
                        : 'border-white/10 hover:border-white/20 bg-white/[0.02]'
                    }`}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                        <p className="text-sm text-white/40">Uploading...</p>
                      </>
                    ) : (
                      <>
                        {isDragging ? (
                          <Upload className="w-8 h-8 text-indigo-400" />
                        ) : (
                          <ImagePlus className="w-8 h-8 text-white/20" />
                        )}
                        <p className="text-sm text-white/40">
                          {isDragging ? 'Drop images here' : 'Drop images here or click to browse'}
                        </p>
                        <p className="text-xs text-white/20">
                          JPEG, PNG, or WebP — max 10MB each
                        </p>
                      </>
                    )}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {/* Helper text */}
                <p className={`text-xs ${imageValidationFailed && totalImageCount === 0 ? 'text-red-400' : 'text-white/30'}`}>
                  1–5 images required per subcategory
                </p>
              </div>

              <AnimatePresence>
                {(error || imageError) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{error || imageError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 rounded-xl border border-white/10 text-white/60 font-medium hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>{uploading ? 'Uploading...' : 'Saving...'}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5" />
                      <span>Save Subcategory</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SubcategoryForm;
