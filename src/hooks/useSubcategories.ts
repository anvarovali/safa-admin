import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface SubcategoryImage {
  id: string;
  subcategory_id: string;
  storage_path: string;
  sort_order: number;
  url: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  sort_order: number;
  names: {
    en: string;
    uz: string;
  };
  category_name?: string;
  image_count?: number;
}

const STORAGE_BUCKET = 'user-uploads';
const STORAGE_PREFIX = 'admin/subcategories';

const VALID_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB

export const isValidImageType = (file: File): boolean =>
  VALID_IMAGE_TYPES.includes(file.type);

export const isValidImageSize = (file: File): boolean =>
  file.size <= MAX_IMAGE_SIZE;

const getFileExtension = (file: File): string => {
  const parts = file.name.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : 'jpg';
};

const getPublicUrl = (storagePath: string): string => {
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
};

export const useSubcategories = (categoryId?: string) => {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSubcategories = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('subcategories')
        .select(`
          id,
          category_id,
          sort_order,
          subcategory_translations (
            language_code,
            name
          ),
          subcategory_images (
            id
          )
        `)
        .order('sort_order', { ascending: true });

      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data: subs, error: subError } = await query;

      if (subError) throw subError;

      const formatted: Subcategory[] = subs.map((sub: any) => {
        const names = { en: '', uz: '' };
        sub.subcategory_translations.forEach((t: any) => {
          if (t.language_code === 'en') names.en = t.name;
          if (t.language_code === 'uz') names.uz = t.name;
        });
        return {
          id: sub.id,
          category_id: sub.category_id,
          sort_order: sub.sort_order,
          names,
          image_count: sub.subcategory_images?.length ?? 0,
        };
      });

      setSubcategories(formatted);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubcategoryImages = async (subcategoryId: string): Promise<SubcategoryImage[]> => {
    const { data, error } = await supabase
      .from('subcategory_images')
      .select('id, subcategory_id, storage_path, sort_order')
      .eq('subcategory_id', subcategoryId)
      .order('sort_order', { ascending: true });

    if (error) throw error;

    return (data || []).map((img: any) => ({
      ...img,
      url: getPublicUrl(img.storage_path),
    }));
  };

  const uploadSubcategoryImages = async (
    subcategoryId: string,
    files: File[]
  ): Promise<SubcategoryImage[]> => {
    const uploaded: SubcategoryImage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = getFileExtension(file);
      const storagePath = `${STORAGE_PREFIX}/${subcategoryId}/${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file);

      if (uploadError) throw uploadError;

      // Get current max sort_order for this subcategory
      const { data: existing } = await supabase
        .from('subcategory_images')
        .select('sort_order')
        .eq('subcategory_id', subcategoryId)
        .order('sort_order', { ascending: false })
        .limit(1);

      const nextSortOrder = (existing && existing.length > 0 ? existing[0].sort_order : -1) + 1 + i;

      const { data: row, error: insertError } = await supabase
        .from('subcategory_images')
        .insert({
          subcategory_id: subcategoryId,
          storage_path: storagePath,
          sort_order: nextSortOrder,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      uploaded.push({
        id: row.id,
        subcategory_id: row.subcategory_id,
        storage_path: row.storage_path,
        sort_order: row.sort_order,
        url: getPublicUrl(row.storage_path),
      });
    }

    return uploaded;
  };

  const deleteSubcategoryImage = async (imageId: string, storagePath: string) => {
    const { error: storageError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([storagePath]);
    if (storageError) throw storageError;

    const { error: dbError } = await supabase
      .from('subcategory_images')
      .delete()
      .eq('id', imageId);
    if (dbError) throw dbError;
  };

  const upsertSubcategory = async (id: string | null, category_id: string, names: { en: string; uz: string }, sort_order: number) => {
    try {
      let subId = id;

      if (!id) {
        const { data: newSub, error: subError } = await supabase
          .from('subcategories')
          .insert({ category_id, sort_order })
          .select()
          .single();
        if (subError) throw subError;
        subId = newSub.id;
      } else {
        const { error: subError } = await supabase
          .from('subcategories')
          .update({ category_id, sort_order })
          .eq('id', id);
        if (subError) throw subError;
      }

      const translations = [
        { subcategory_id: subId, language_code: 'en', name: names.en },
        { subcategory_id: subId, language_code: 'uz', name: names.uz },
      ];

      for (const trans of translations) {
        const { error: transError } = await supabase
          .from('subcategory_translations')
          .upsert(trans, { onConflict: 'subcategory_id,language_code' });
        if (transError) throw transError;
      }

      await fetchSubcategories();
      return { success: true, subcategoryId: subId };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const deleteSubcategory = async (id: string) => {
    try {
      // Clean up storage files before deleting the subcategory
      const { data: files } = await supabase.storage
        .from(STORAGE_BUCKET)
        .list(`${STORAGE_PREFIX}/${id}`);

      if (files && files.length > 0) {
        const paths = files.map((f) => `${STORAGE_PREFIX}/${id}/${f.name}`);
        await supabase.storage.from(STORAGE_BUCKET).remove(paths);
      }

      const { error } = await supabase.from('subcategories').delete().eq('id', id);
      if (error) throw error;
      await fetchSubcategories();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchSubcategories();
  }, [categoryId]);

  return {
    subcategories,
    loading,
    error,
    refresh: fetchSubcategories,
    upsertSubcategory,
    deleteSubcategory,
    fetchSubcategoryImages,
    uploadSubcategoryImages,
    deleteSubcategoryImage,
  };
};
