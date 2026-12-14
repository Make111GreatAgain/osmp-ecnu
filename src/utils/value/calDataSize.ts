import { reactive } from 'vue';

const DEFAULT_BYTES_PER_RECORD = 256;

// 运行时由 RappaMaster /models 接口动态注册，不保留任何硬编码模型常量
const dataRates = reactive<Record<string, number>>({});

export function registerModelDataRates(rates: Record<string, number>) {
  Object.keys(dataRates).forEach((k) => {
    delete dataRates[k];
  });
  Object.entries(rates || {}).forEach(([modelName, bytes]) => {
    if (modelName && typeof bytes === 'number' && bytes > 0) {
      dataRates[modelName] = bytes;
      dataRates[modelName.toUpperCase()] = bytes;
    }
  });
}

function getRateForModel(model: string): number {
  if (!model) return DEFAULT_BYTES_PER_RECORD;
  return dataRates[model] ?? dataRates[String(model).toUpperCase()] ?? DEFAULT_BYTES_PER_RECORD;
}

const units = [
  { unit: 'TB', divisor: 1024 ** 4 },
  { unit: 'GB', divisor: 1024 ** 3 },
  { unit: 'MB', divisor: 1024 ** 2 },
  { unit: 'KB', divisor: 1024 },
  { unit: 'B', divisor: 1 },
];

function formatBytes(totalBytes: number, type: string, isStr = true) {
  const safeBytes = Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : 0;
  let selectedUnit: any;

  if (type == 'AUTO') {
    selectedUnit = units[4];
    for (const unit of units) {
      if (safeBytes >= unit.divisor) {
        selectedUnit = unit;
        break;
      }
    }
  } else {
    selectedUnit = units.find((it) => it.unit == type) || units[4];
  }

  const value = safeBytes / selectedUnit.divisor;
  const formatted = value.toFixed(2);
  return isStr ? `${formatted} ${selectedUnit.unit}` : formatted;
}

export function calculateDataSize(n, model, type, isStr = true) {
  const count = Number(n) || 0;
  const totalBytes = count * getRateForModel(model);
  return formatBytes(totalBytes, type, isStr);
}

export function calculateDataMapSize(dataGroup, type, isStr = true) {
  let totalBytes = 0;
  if (dataGroup && typeof dataGroup === 'object') {
    for (const [modelName, rawCount] of Object.entries(dataGroup)) {
      const count = Number(rawCount) || 0;
      if (count > 0) {
        totalBytes += count * getRateForModel(modelName);
      }
    }
  }
  return formatBytes(totalBytes, type, isStr);
}
