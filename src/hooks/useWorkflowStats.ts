import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { fetchTestUserIds, buildNotInFilter } from '../lib/testUsers';

export interface SummaryStats {
  totalWorkflows: number;
  activeWorkflows: number;
  inactiveWorkflows: number;
  comingSoonWorkflows: number;
  totalPurchases: number;
  totalGenerations: number;
  categoryCount: number;
  subcategoryCount: number;
}

export interface SubcategoryNode {
  id: string;
  name: string;
  workflowCount: number;
}

export interface CategoryNode {
  id: string;
  name: string;
  totalWorkflows: number;
  activeWorkflows: number;
  subcategories: SubcategoryNode[];
}

export interface WorkflowPopularityRow {
  id: string;
  name: string;
  categoryName: string;
  purchases: number;
  generations: number;
  successRate: number;
}

type SortField = 'purchases' | 'generations' | 'successRate';
type SortDirection = 'asc' | 'desc';

export const useWorkflowStats = () => {
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [categoryTree, setCategoryTree] = useState<CategoryNode[]>([]);
  const [uncategorizedCount, setUncategorizedCount] = useState(0);
  const [categoryTreeLoading, setCategoryTreeLoading] = useState(true);

  const [popularityRows, setPopularityRows] = useState<WorkflowPopularityRow[]>([]);
  const [popularityLoading, setPopularityLoading] = useState(true);

  const [sortField, setSortField] = useState<SortField>('purchases');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const handleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDirection((d) => (d === 'desc' ? 'asc' : 'desc'));
        return prev;
      }
      setSortDirection('desc');
      return field;
    });
  }, []);

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      let purchasesQuery = supabase.from('user_workflows').select('id', { count: 'exact', head: true });
      let generationsQuery = supabase.from('generations').select('id', { count: 'exact', head: true });
      if (notIn) {
        purchasesQuery = purchasesQuery.not('user_id', 'in', notIn);
        generationsQuery = generationsQuery.not('user_id', 'in', notIn);
      }

      const [workflowsRes, purchasesRes, generationsRes, categoriesRes, subcategoriesRes] =
        await Promise.all([
          supabase.from('workflows').select('id, is_active, is_coming_soon'),
          purchasesQuery,
          generationsQuery,
          supabase.from('categories').select('id', { count: 'exact', head: true }),
          supabase.from('subcategories').select('id', { count: 'exact', head: true }),
        ]);

      const workflows = workflowsRes.data || [];
      const totalWorkflows = workflows.length;
      const comingSoonWorkflows = workflows.filter((w) => w.is_coming_soon === true).length;
      const activeWorkflows = workflows.filter((w) => w.is_active === true && w.is_coming_soon !== true).length;
      const inactiveWorkflows = workflows.filter((w) => w.is_active === false).length;

      setSummary({
        totalWorkflows,
        activeWorkflows,
        inactiveWorkflows,
        comingSoonWorkflows,
        totalPurchases: purchasesRes.count ?? 0,
        totalGenerations: generationsRes.count ?? 0,
        categoryCount: categoriesRes.count ?? 0,
        subcategoryCount: subcategoriesRes.count ?? 0,
      });
    } catch {
      // non-critical
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const fetchCategoryTree = useCallback(async () => {
    setCategoryTreeLoading(true);
    try {
      const [categoriesRes, subcategoriesRes, workflowsRes] = await Promise.all([
        supabase
          .from('categories')
          .select('id, category_translations(language_code, name)')
          .order('sort_order', { ascending: true }),
        supabase
          .from('subcategories')
          .select('id, category_id, subcategory_translations(language_code, name)')
          .order('sort_order', { ascending: true }),
        supabase.from('workflows').select('id, category_id, subcategory_id, is_active'),
      ]);

      const categories = categoriesRes.data || [];
      const subcategories = subcategoriesRes.data || [];
      const workflows = workflowsRes.data || [];

      const wfBySubcat = new Map<string, number>();
      const wfByCat = new Map<string, { total: number; active: number }>();
      let uncategorized = 0;

      for (const wf of workflows) {
        if (!wf.category_id) {
          uncategorized++;
          continue;
        }

        const catEntry = wfByCat.get(wf.category_id) || { total: 0, active: 0 };
        catEntry.total++;
        if (wf.is_active) catEntry.active++;
        wfByCat.set(wf.category_id, catEntry);

        if (wf.subcategory_id) {
          wfBySubcat.set(wf.subcategory_id, (wfBySubcat.get(wf.subcategory_id) || 0) + 1);
        }
      }

      setUncategorizedCount(uncategorized);

      const tree: CategoryNode[] = categories.map((cat: any) => {
        const enTranslation = (cat.category_translations || []).find(
          (t: any) => t.language_code === 'en'
        );
        const catSubcategories = subcategories
          .filter((sc: any) => sc.category_id === cat.id)
          .map((sc: any) => {
            const scEnTranslation = (sc.subcategory_translations || []).find(
              (t: any) => t.language_code === 'en'
            );
            return {
              id: sc.id,
              name: scEnTranslation?.name || 'Unnamed',
              workflowCount: wfBySubcat.get(sc.id) || 0,
            };
          });

        const catStats = wfByCat.get(cat.id) || { total: 0, active: 0 };
        return {
          id: cat.id,
          name: enTranslation?.name || 'Unnamed',
          totalWorkflows: catStats.total,
          activeWorkflows: catStats.active,
          subcategories: catSubcategories,
        };
      });

      setCategoryTree(tree);
    } catch {
      // non-critical
    } finally {
      setCategoryTreeLoading(false);
    }
  }, []);

  const fetchPopularity = useCallback(async () => {
    setPopularityLoading(true);
    try {
      const testUserIds = await fetchTestUserIds();
      const notIn = buildNotInFilter(testUserIds);

      let purchasesQuery = supabase.from('user_workflows').select('workflow_id');
      let generationsQuery = supabase.from('generations').select('workflow_id, status');
      if (notIn) {
        purchasesQuery = purchasesQuery.not('user_id', 'in', notIn);
        generationsQuery = generationsQuery.not('user_id', 'in', notIn);
      }

      const [workflowsRes, purchasesRes, generationsRes] = await Promise.all([
        supabase
          .from('workflows')
          .select('id, name_en, category_id, category_translations:categories!workflows_category_id_fkey(category_translations(language_code, name))'),
        purchasesQuery,
        generationsQuery,
      ]);

      const workflows = workflowsRes.data || [];
      const purchases = purchasesRes.data || [];
      const generations = generationsRes.data || [];

      const purchasesByWf = new Map<string, number>();
      for (const p of purchases) {
        if (p.workflow_id) {
          purchasesByWf.set(p.workflow_id, (purchasesByWf.get(p.workflow_id) || 0) + 1);
        }
      }

      const gensByWf = new Map<string, { total: number; completed: number }>();
      for (const g of generations) {
        if (g.workflow_id) {
          const entry = gensByWf.get(g.workflow_id) || { total: 0, completed: 0 };
          entry.total++;
          if (g.status === 'completed') entry.completed++;
          gensByWf.set(g.workflow_id, entry);
        }
      }

      const rows: WorkflowPopularityRow[] = workflows.map((wf: any) => {
        const catTranslations = wf.category_translations?.category_translations || [];
        const enCat = catTranslations.find((t: any) => t.language_code === 'en');
        const genData = gensByWf.get(wf.id) || { total: 0, completed: 0 };
        const successRate = genData.total > 0 ? Math.round((genData.completed / genData.total) * 100) : 0;

        return {
          id: wf.id,
          name: wf.name_en || 'Unnamed',
          categoryName: enCat?.name || 'Uncategorized',
          purchases: purchasesByWf.get(wf.id) || 0,
          generations: genData.total,
          successRate,
        };
      });

      setPopularityRows(rows);
    } catch {
      // non-critical
    } finally {
      setPopularityLoading(false);
    }
  }, []);

  const sortedPopularityRows = [...popularityRows].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    return sortDirection === 'desc' ? bVal - aVal : aVal - bVal;
  });

  useEffect(() => {
    fetchSummary();
    fetchCategoryTree();
    fetchPopularity();
  }, []);

  return {
    summary,
    summaryLoading,
    categoryTree,
    uncategorizedCount,
    categoryTreeLoading,
    popularityRows: sortedPopularityRows,
    popularityLoading,
    sortField,
    sortDirection,
    handleSort,
  };
};
