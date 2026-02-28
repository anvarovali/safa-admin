import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export interface Category {
  id: string;
  sort_order: number;
  names: {
    en: string;
    uz: string;
  };
}

export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const { data: cats, error: catError } = await supabase
        .from('categories')
        .select(`
          id,
          sort_order,
          category_translations (
            language_code,
            name
          )
        `)
        .order('sort_order', { ascending: true });

      if (catError) throw catError;

      const formattedCategories: Category[] = cats.map((cat: any) => {
        const names = { en: '', uz: '' };
        cat.category_translations.forEach((t: any) => {
          if (t.language_code === 'en') names.en = t.name;
          if (t.language_code === 'uz') names.uz = t.name;
        });
        return {
          id: cat.id,
          sort_order: cat.sort_order,
          names,
        };
      });

      setCategories(formattedCategories);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const upsertCategory = async (id: string | null, names: { en: string; uz: string }, sort_order: number) => {
    try {
      let categoryId = id;

      if (!id) {
        // Create new category
        const { data: newCat, error: catError } = await supabase
          .from('categories')
          .insert({ sort_order })
          .select()
          .single();
        if (catError) throw catError;
        categoryId = newCat.id;
      } else {
        // Update existing category
        const { error: catError } = await supabase
          .from('categories')
          .update({ sort_order })
          .eq('id', id);
        if (catError) throw catError;
      }

      // Upsert translations
      const translations = [
        { category_id: categoryId, language_code: 'en', name: names.en },
        { category_id: categoryId, language_code: 'uz', name: names.uz },
      ];

      for (const trans of translations) {
        const { error: transError } = await supabase
          .from('category_translations')
          .upsert(trans, { onConflict: 'category_id,language_code' });
        if (transError) throw transError;
      }

      await fetchCategories();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      // 1. Get subcategory IDs for this category
      const { data: subs, error: subErr } = await supabase
        .from('subcategories')
        .select('id')
        .eq('category_id', id);
      if (subErr) throw subErr;
      const subIds = (subs ?? []).map((s: any) => s.id);

      // 2. Delete workflows in this category (children auto-cascade via ON DELETE CASCADE)
      const { error: wfErr } = await supabase
        .from('workflows')
        .delete()
        .eq('category_id', id);
      if (wfErr) throw wfErr;

      // 3. Delete subcategory translations
      if (subIds.length > 0) {
        const { error: stErr } = await supabase
          .from('subcategory_translations')
          .delete()
          .in('subcategory_id', subIds);
        if (stErr) throw stErr;
      }

      // 4. Delete subcategories (subcategory_images auto-cascade)
      const { error: sErr } = await supabase
        .from('subcategories')
        .delete()
        .eq('category_id', id);
      if (sErr) throw sErr;

      // 5. Delete category translations
      const { error: ctErr } = await supabase
        .from('category_translations')
        .delete()
        .eq('category_id', id);
      if (ctErr) throw ctErr;

      // 6. Delete the category
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;

      await fetchCategories();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return { categories, loading, error, refresh: fetchCategories, upsertCategory, deleteCategory };
};
