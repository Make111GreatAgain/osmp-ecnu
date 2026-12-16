import { computed, ref } from 'vue';
import { getModelConfigsApi } from '/@/api/demo/finDataSynthSecurityApi';
import { registerModelDataRates } from './calDataSize';
import { registerModelTypeMappings } from './typeConvert';

export interface DatasetOptionItem {
  label: string;
  value: string;
  params?: Record<string, any>;
}

export interface ParamOptionItem {
  label: string;
  value: any;
}

export interface ParamSpecItem {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select' | string;
  default?: any;
  options?: ParamOptionItem[];
  description?: string;
}

export interface ModelConfigItem {
  id: number;
  name: string;
  label?: string;
  targetModel?: string;
  category?: string;
  categoryLabel?: string;
  outputType: string;
  datasetType?: string;
  taskExpireSeconds?: number;
  scheduleMode?: string;
  maxConcurrency?: number;
  isPlatformSim?: boolean;
  bytesPerRecord?: number;
  showInStats?: boolean;
  showInCreate?: boolean;
  datasets?: DatasetOptionItem[];
  defaultParams?: Record<string, any>;
  paramSpecs?: ParamSpecItem[];
}

export interface CategoryOptionItem {
  value: string;
  label: string;
}

// 纯配置驱动的模型目录：完全来自 RappaMaster /models 接口，无任何硬编码模型常量
const modelList = ref<ModelConfigItem[]>([]);
let inflightLoad: Promise<ModelConfigItem[]> | null = null;
let loadedOnce = false;

function applyModelCatalog(items: ModelConfigItem[]) {
  modelList.value = Array.isArray(items) ? items : [];
  const rates: Record<string, number> = {};
  for (const item of modelList.value) {
    if (item?.name && item.bytesPerRecord && item.bytesPerRecord > 0) {
      rates[item.name] = item.bytesPerRecord;
    }
  }
  registerModelDataRates(rates);
  registerModelTypeMappings(modelList.value);
}

export async function loadModelCatalog(force = false): Promise<ModelConfigItem[]> {
  if (loadedOnce && !force) {
    return modelList.value;
  }
  if (inflightLoad && !force) {
    return inflightLoad;
  }
  inflightLoad = getModelConfigsApi()
    .then((items: ModelConfigItem[]) => {
      applyModelCatalog(items || []);
      loadedOnce = true;
      return modelList.value;
    })
    .catch((err) => {
      console.error('Failed to load model catalog from RappaMaster /models:', err);
      return modelList.value;
    })
    .finally(() => {
      inflightLoad = null;
    });
  return inflightLoad;
}

export function resolveDatasetLabel(datasetValue: string): string {
  if (!datasetValue) return '';
  for (const m of modelList.value) {
    for (const ds of m.datasets || []) {
      if (ds.value === datasetValue) {
        return ds.label || ds.value;
      }
    }
  }
  return datasetValue;
}

export function useModelCatalog() {
  const createEnabledModels = computed(() =>
    modelList.value.filter((m) => m && m.showInCreate !== false)
  );

  const categories = computed<CategoryOptionItem[]>(() => {
    const seen = new Map<string, string>();
    for (const m of createEnabledModels.value) {
      const key = m.category || m.datasetType || m.outputType;
      if (!key) continue;
      if (!seen.has(key)) {
        seen.set(key, m.categoryLabel || m.datasetType || key);
      }
    }
    return Array.from(seen.entries()).map(([value, label]) => ({ value, label }));
  });

  const historyModelNames = computed<string[]>(() =>
    createEnabledModels.value.map((m) => m.name).filter(Boolean)
  );

  const getModelsByCategory = (category: string): Array<{ label: string; value: string }> => {
    if (!category) return [];
    return createEnabledModels.value
      .filter((m) => (m.category || m.datasetType || m.outputType) === category)
      .map((m) => ({ label: m.label || m.name, value: m.name }));
  };

  const getDatasetsByModel = (modelName: string): DatasetOptionItem[] => {
    if (!modelName) return [];
    const found = modelList.value.find((m) => m.name === modelName);
    return found?.datasets ? [...found.datasets] : [];
  };

  const getParamSpecsByModel = (modelName: string): ParamSpecItem[] => {
    if (!modelName) return [];
    const found = modelList.value.find((m) => m.name === modelName);
    return found?.paramSpecs ? [...found.paramSpecs] : [];
  };

  const buildInitialParamsForModel = (modelName: string, datasetValue?: string): Record<string, any> => {
    const initial: Record<string, any> = {};
    const found = modelList.value.find((m) => m.name === modelName);
    if (!found) return initial;
    if (found.defaultParams) {
      for (const [k, v] of Object.entries(found.defaultParams)) {
        if (v !== undefined && v !== null) {
          initial[k] = v;
        }
      }
    }
    for (const spec of found.paramSpecs || []) {
      if (!spec?.key) continue;
      if (spec.default !== undefined && spec.default !== null) {
        initial[spec.key] = spec.default;
      } else if (spec.type === 'boolean') {
        if (initial[spec.key] === undefined) {
          initial[spec.key] = false;
        }
      } else if (initial[spec.key] === undefined) {
        initial[spec.key] = undefined;
      }
    }
    if (datasetValue) {
      const ds = (found.datasets || []).find((d) => d.value === datasetValue);
      if (ds?.params) {
        Object.assign(initial, ds.params);
      }
    }
    return initial;
  };

  const resolveTargetModel = (modelName: string): string => {
    const found = modelList.value.find((m) => m.name === modelName);
    if (found?.targetModel) {
      return found.targetModel;
    }
    return modelName;
  };

  return {
    modelList,
    categories,
    historyModelNames,
    getModelsByCategory,
    getDatasetsByModel,
    getParamSpecsByModel,
    buildInitialParamsForModel,
    resolveTargetModel,
    resolveDatasetLabel,
    loadModelCatalog,
  };
}
