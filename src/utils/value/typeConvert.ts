import { reactive } from 'vue';

// 运行时由 RappaMaster /models 接口动态注册，不保留硬编码模型/数据集映射
const datasetToModelMap = reactive<Record<string, string>>({});
const modelToShowMap = reactive<Record<string, string>>({});

export interface TypeConvertModelEntry {
  name: string;
  categoryLabel?: string;
  datasetType?: string;
  datasets?: Array<{ label: string; value: string }>;
}

export function registerModelTypeMappings(models: TypeConvertModelEntry[]) {
  Object.keys(datasetToModelMap).forEach((k) => delete datasetToModelMap[k]);
  Object.keys(modelToShowMap).forEach((k) => delete modelToShowMap[k]);

  for (const m of models || []) {
    if (!m?.name) continue;
    const displayType = m.categoryLabel || m.datasetType || '';
    if (displayType) {
      modelToShowMap[m.name] = displayType;
      modelToShowMap[m.name.toUpperCase()] = displayType;
    }
    for (const ds of m.datasets || []) {
      if (ds?.value && !datasetToModelMap[ds.value]) {
        datasetToModelMap[ds.value] = m.name;
      }
    }
  }
}

export function datasetToModel(datasetName: string) {
  if (!datasetName) return '';
  return datasetToModelMap[datasetName] || '';
}

export function modelToShow(modelName: string) {
  if (!modelName) return '';
  return modelToShowMap[modelName] || modelToShowMap[String(modelName).toUpperCase()] || '';
}
