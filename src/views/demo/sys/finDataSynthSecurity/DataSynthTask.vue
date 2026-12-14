<template>
  <div>
    <a-card title="新建合成任务">
      <a-form layout="vertical">
        <!-- 第一行：合成数据类型、模型、数据集 -->
        <a-row :gutter="16">
          <a-col :span="6">
            <a-form-item label="合成数据类型">
              <a-select v-model:value="newTask.dataType" placeholder="请选择合成数据类型" @change="updateModels">
                <a-select-option value="time_series">时序数据</a-select-option>
                <a-select-option value="graph">图数据</a-select-option>
                <a-select-option value="table">关系表格数据</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="选择模型">
              <a-select v-model:value="newTask.model" placeholder="请选择模型" :disabled="!newTask.dataType"
                @change="updateDatasets">
                <a-select-option v-for="model in availableModels" :key="model.value" :value="model.value">
                  {{ model.label }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="选择参数集">
              <a-select v-model:value="newTask.dataset" placeholder="请选择参数集" :disabled="!newTask.model">
                <a-select-option v-for="dataset in availableDatasets" :key="dataset.value" :value="dataset.value">
                  {{ dataset.label }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 第二行：合成数量和任务名称 -->
        <a-row :gutter="16" align="middle">
          <a-col :span="6">
            <a-form-item label="合成数量（单位：条）">
              <a-input-number v-model:value="newTask.synthesisAmount" :min="1" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="合成任务名称">
              <a-input v-model:value="newTask.taskName" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <div style="width: 100%; display: flex; justify-content: center">
          <a-button type="primary" @click="createTask">提交任务</a-button>
        </div>
      </a-form>
    </a-card>
    <!-- 任务管理 Tabs -->
    <div style="margin-top: 0px; padding: 20px; justify-content: center">
      <a-tabs v-model:activeKey="activeTab" type="card">
        <a-tab-pane key="history" tab="历史合成任务">
          <a-card style="margin-bottom: 16px">
            <a-form
              :model="filters"
              class="history-task-filters"
              :label-col="{ style: { width: '112px' } }"
              :wrapper-col="{ style: { flex: 1, minWidth: 0 } }"
              @finish="applyFilters"
            >
              <a-row :gutter="24">
                <a-col :xs="24" :sm="12" :lg="8">
                  <a-form-item label="合成任务ID" name="taskID">
                    <a-input v-model:value="filters.taskID" placeholder="输入任务ID，支持模糊搜索" allow-clear />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :sm="12" :lg="8">
                  <a-form-item label="合成任务名称" name="taskName">
                    <a-input v-model:value="filters.taskName" placeholder="输入任务名称，支持模糊搜索" allow-clear />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :sm="12" :lg="8">
                  <a-form-item label="交易哈希" name="txHash">
                    <a-input v-model:value="filters.txHash" placeholder="输入交易哈希，支持模糊搜索" allow-clear />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :sm="12" :lg="8">
                  <a-form-item label="合成状态" name="status">
                    <a-select v-model:value="filters.status" placeholder="全部状态" allow-clear>
                      <a-select-option :value="0">已完成</a-select-option>
                      <a-select-option :value="1">处理中</a-select-option>
                      <a-select-option :value="2">失败</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :sm="12" :lg="8">
                  <a-form-item label="合成模型" name="model">
                    <a-select v-model:value="filters.model" placeholder="全部模型" allow-clear>
                      <a-select-option v-for="model in historyModels" :key="model" :value="model">{{ model }}</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :sm="12" :lg="8">
                  <a-form-item label="任务创建日期">
                    <RangePicker
                      v-model:value="taskDateRange"
                      format="YYYY-MM-DD"
                      value-format="YYYY-MM-DD"
                      :placeholder="['开始日期', '结束日期']"
                      style="width: 100%"
                    />
                  </a-form-item>
                </a-col>
              </a-row>
              <div class="history-task-filter-actions">
                <a-space>
                  <a-button type="primary" html-type="submit">搜索</a-button>
                  <a-button @click="resetFilters">重置</a-button>
                </a-space>
              </div>
            </a-form>
          </a-card>

          <!-- 任务表格 -->
          <BasicTable @register="histCompTasksTable" :scroll="{ x: 100, y: 400 }">
            <!-- <template #form-taskCompTime="{ model, field }">
              <div class="formSlot">
                <a-range-picker v-model:value="model[field]" format="YYYY-MM-DD" />
                <div class="date-select-btn">
                  <a-button type="text" @click="selectDate('today')">今日</a-button>
                  <a-button type="text" @click="selectDate('yesterday')">昨日</a-button>
                  <a-button type="text" @click="selectDate('lastSevendays')">最近7天</a-button>
                  <a-button type="text" @click="selectDate('lastThirtyDays')">最近30天</a-button>
                </div>
              </div>
            </template> -->
            <template #action="{ record }">
              <a-button type="link" @click="showSynthModal(record)">合成详情</a-button>
              <a-button type="link" :disabled="record.status !== 0"
                @click="handleDownloadStream(record)">下载数据</a-button>
              <a-button type="link" @click="evidencePage(record.taskID)">查看凭证</a-button>
              <a-button type="link" :disabled="record.status !== 0"
                @click="handleUploadTaskStream(record)">上传数据</a-button>
              <!-- <a-button type="link" danger @click="deleteClick(record)">删除</a-button> -->
            </template>
            <template #txHash="{ record }">
              <a-typography-paragraph copyable>
                {{ record.txHash }}
              </a-typography-paragraph>
            </template>
            <template #taskId="{ record }">
              <a-typography-paragraph copyable>
                {{ record.taskID }}
              </a-typography-paragraph>
            </template>
          </BasicTable>
        </a-tab-pane>
      </a-tabs>
    </div>

    <a-modal v-model:open="nodeModalVisable" title="并行合成详情" :style="{ width: '800px' }" centered
      @ok="nodeModalVisable = false">
      <template #footer>
        <a-button key="back" @click="nodeModalVisable = false">返回</a-button>
      </template>
      <!-- <a-list bordered size="large">
        <a-list-item>
          <span><strong>区块哈希:</strong> <a-tag color="pink">{{ blockItem.blockHash }}</a-tag></span>
        </a-list-item>
        <a-list-item>
          <span><strong>父区块哈希:</strong> <a-tag color="orange">{{ blockItem.parentHash }}</a-tag></span>
        </a-list-item>
        <a-list-item>
          <span><strong>区块高度:</strong> <a-tag color="green">{{ blockItem.blockHeight }}</a-tag></span>
          <span><strong>交易数量:</strong> <a-tag color="blue">{{ blockItem.nbTransactions }}</a-tag></span>
        </a-list-item>
        <a-list-item>
          <span><strong>Merkle Root:</strong> <a-tag color="cyan">{{ blockItem.merkleRoot }}</a-tag></span>
        </a-list-item>
        <a-list-item>
          <div>
            <span><strong>交易哈希:</strong></span>
            <BasicTable v-if="blockItem.txHashs && blockItem.txHashs.length > 0" :data-source="blockItem.txHashs"
              :columns="blockInfoColumn" bordered size="small" row-key="index" :pagination="false" />
            <span v-else>暂无交易</span>
          </div>
        </a-list-item>
      </a-list> -->
      <BasicTable :data-source="dataItem.nodes" :columns="nodeInfoColumn" bordered size="small" row-key="index"
        :pagination="false">
        <template #nodeId="{ record }">
          <div>
            <img :src="ECNU_ICON" :style="{ width: '50px', height: '50px' }" />
            {{ record.nodeId }}
          </div>
        </template>
      </BasicTable>
    </a-modal>
    <!-- 上传数据弹窗 -->
    <a-modal v-model:open="uploadModalVisible" title="上传任务数据" :style="{ width: '800px' }"
      :maskStyle="{ backgroundColor: 'rgba(0, 0, 0, 0.1)', boxShadow: 'none' }" centered :closable="true"
      :maskClosable="false" @ok="handleUploadConfirm" @cancel="handleUploadCancel">

      <template #footer>
        <a-button key="cancel" @click="handleUploadCancel">取消</a-button>
        <a-button key="submit" type="primary" :loading="uploading" @click="handleUploadConfirm">上传</a-button>
      </template>

      <div style="padding: 20px 25px;">
        <div style="margin-bottom: 20px; font-size: 16px; color: #333;">
          <strong>合成任务ID：</strong>{{ uploadForm.taskID }}
          <span style="margin-left: 20px;">
            <strong>任务名称：</strong>{{ uploadForm.taskName }}
          </span>
        </div>

        <a-form :model="uploadForm" layout="vertical">
          <a-form-item label="数据类型">
            <a-select v-model:value="uploadForm.dataType" placeholder="请选择数据类型">
              <a-select-option value="creditCardFraud">信用卡欺诈</a-select-option>
              <a-select-option value="marginDetection">配资检测</a-select-option>
              <a-select-option value="marketRisk">市场风险</a-select-option>
            </a-select>
          </a-form-item>

          <a-form-item label="用途">
            <a-input v-model:value="uploadForm.purpose" placeholder="请输入用途（可选）" />
          </a-form-item>

          <a-form-item label="描述">
            <a-textarea v-model:value="uploadForm.description" placeholder="请输入描述（可选）" :rows="3" />
          </a-form-item>

          <a-form-item label="创建人">
            <a-input v-model:value="uploadForm.createBy" :disabled="isHostAccess" placeholder="请输入创建人（可选）" />
          </a-form-item>
        </a-form>
      </div>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { BasicTable } from '/@/components/Table';
import { useSearchTable } from '../../table/components/useSearchTable';
import { createTaskApi, downLoadCollectApi, getSynthDataApi, uploadTaskApi, type SynthTaskFilters } from '/@/api/demo/finDataSynthSecurityApi';
import { message, RangePicker } from 'ant-design-vue';
import { useRouter } from 'vue-router';
import { calculateDataSize } from '/@/utils/value/calDataSize';
import { isWujieEnvironment, getHostDisplayName, navigateWujieHost } from '/@/utils/wujie';
import ECNU_ICON from '/@/assets/ecnu.png';

const router = useRouter();

// 跳转并传参（query 方式）
const evidencePage = (taskId) => {
  const target = router.resolve({ path: '/finDataSynthSecurity/evidencePreserve', query: { taskId } });
  if (navigateWujieHost(target.fullPath)) return;
  router.push({
    path: '/finDataSynthSecurity/evidencePreserve',
    query: { taskId: taskId },
  });
};

// 任务搜索条件
const filters = ref<SynthTaskFilters>({});
const taskDateRange = ref<[string, string] | null>(null);
const historyModels = ['CTGAN', 'BAED', 'FINKAN', 'ABM', 'ABM_V2'];
const appliedFilters = ref<SynthTaskFilters>({});
const { histCompTasksTable, reload } = useSearchTable(() => appliedFilters.value);

const applyFilters = () => {
  appliedFilters.value = {
    taskID: filters.value.taskID?.trim(),
    taskName: filters.value.taskName?.trim(),
    txHash: filters.value.txHash?.trim(),
    status: filters.value.status,
    model: filters.value.model,
    startDate: taskDateRange.value?.[0],
    endDate: taskDateRange.value?.[1],
  };
  reload({ page: 1 });
};

const resetFilters = () => {
  filters.value = {};
  taskDateRange.value = null;
  appliedFilters.value = {};
  reload({ page: 1 });
};

// 选中的 tab
const activeTab = ref('history');

// 合成详情
const nodeModalVisable = ref<boolean>(false);

// 新建任务表单数据
const newTask = ref({
  taskName: 'default',
  dataType: '', // 数据类型
  model: '', // 选择的模型
  dataset: '', // 选择的数据集
  synthesisAmount: 1, // 合成数量（条）
});

// 可用模型映射
const modelMapping = {
  time_series: [{ label: 'ABM', value: 'ABM' }],
  graph: [{ label: 'BAED', value: 'BAED' }, { label: 'TRADINGNET', value: 'TRADINGNET' }],
  table: [{ label: 'FINKAN', value: 'FINKAN' }, { label: 'TRADINGACCOUT', value: 'TRADINGACCOUT' }, { label: 'CTGAN', value: 'CTGAN' }],
};

// 可用数据集映射
const datasetMapping = {
  ABM: [{ label: 'ABM_SHL2', value: 'SHL2 TA0_600519_202401-202402_defreg' }],
  BAED: [{ label: 'elliptic', value: 'elliptic' }],
  FINKAN: [{ label: 'credit_card_default', value: 'default of credit card clients' }, { label: 'FINKAN_OutSample', value: 'FINKAN_OutSample' }],
  TRADINGNET: [{ label: 'TRADINGNET_SampleAccounts', value: 'TRADINGNET_SampleAccounts' }],
  TRADINGACCOUT: [{ label: 'TRADINGACCOUT_DARASET', value: 'TRADINGACCOUT_DATASET' }],
  CTGAN: [{ label: 'credit_card_default', value: 'default of credit card clients' }],
};

// 计算可用模型
const availableModels = computed(() => {
  return newTask.value.dataType ? modelMapping[newTask.value.dataType] : [];
});

// 计算可用数据集
const availableDatasets = computed(() => {
  return newTask.value.model ? datasetMapping[newTask.value.model] : [];
});

// 当选择数据类型时，更新可选模型
const updateModels = () => {
  newTask.value.model = '';
  newTask.value.dataset = '';
};

// 当选择模型时，更新可选数据集
const updateDatasets = () => {
  newTask.value.dataset = '';
};

// 提交任务
const createTask = async () => {
  console.log('创建任务:', newTask.value);
  let my_model=newTask.value.model;
  // 临时替换
  if (newTask.value.model == 'TRADINGACCOUT') {
    my_model = 'FINKAN';
  } else if (newTask.value.model == 'TRADINGNET') {
    my_model = 'BAED';
  }
  const res = await createTaskApi({
    name: newTask.value.taskName,
    model: my_model,
    params: {
      dataset: newTask.value.dataset,
    },
    size: newTask.value.synthesisAmount,
    isReliable: true,
  });
  if (res.status == 'OK') {
    message.success('创建成功');
    newTask.value = {
      taskName: 'default',
      dataType: '', // 数据类型
      model: '', // 选择的模型
      dataset: '', // 选择的数据集
      synthesisAmount: 1, // 合成数量（条）
    };
    setTimeout(() => reload(), 5000);
  } else {
    message.error('创建失败');
  }
};

let reloadTimer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  reloadTimer = setInterval(function () {
    reload();
  }, 10000);
});

onBeforeUnmount(() => {
  if (reloadTimer) clearInterval(reloadTimer);
});

let dataItem = ref({
  model: 'default',
  nodes: [],
});

const nodeInfoColumn = [
  {
    title: '节点ID',
    dataIndex: 'nodeId',
    key: 'nodeId',
    slots: {
      customRender: 'nodeId',
    },
  },
  { title: '合成数据量', dataIndex: 'data', key: 'data' },
];

//查询合成详情
const showSynthModal = async (task) => {
  // 1. 调用接口获取数据（假设已通过其他方式获取到接口返回的data）
  const res = await getSynthDataApi({
    query: 'TaskOnNodesQuery',
    taskID: task.taskID,
  });
  dataItem.value = {
    model: task.model,
    nodes: Object.entries(res.data.nodeInfo).map(([nodeId, data]) => ({
      nodeId: `ECNU-合成节点-${nodeId}`,
      data: calculateDataSize(data, task.model, 'AUTO'),
    })),
  };
  nodeModalVisable.value = true;
};

// const handleDownload = async (task) => {
//   try {
//     // 1. 调用接口获取数据（假设已通过其他方式获取到接口返回的data）
//     const response = await getCollectApi({
//       query: "CollectTaskQuery",
//       taskID: task.taskID,
//       size: task.total
//     })
//     const { file, filename } = response.data

//     // 2. Base64转Blob
//     const byteCharacters = atob(file)
//     const byteNumbers = new Uint8Array(byteCharacters.length)
//     for (let i = 0; i < byteCharacters.length; i++) {
//       byteNumbers[i] = byteCharacters.charCodeAt(i)
//     }
//     const byteArray = new Uint8Array(byteNumbers)
//     const blob = new Blob([byteArray])

//     // 3. 创建下载链接
//     const link = document.createElement('a')
//     link.href = URL.createObjectURL(blob)
//     // 根据数据类型决定文件扩展名: 图数据类型返回json文件，其他返回csv文件
//     const fileExtension = task.model === 'BAED' ? '.json' : '.csv'
//     link.download = filename + fileExtension // 使用接口返回的文件名
//     link.style.display = 'none'

//     // 4. 触发下载
//     document.body.appendChild(link)
//     link.click()
//     document.body.removeChild(link)
//     URL.revokeObjectURL(link.href)

//     // 5. 可选：显示成功提示
//     message.success('文件下载成功')
//   } catch (error) {
//     console.error('下载失败:', error)
//     message.error('文件下载失败')
//   }
// }

const handleDownloadStream = async (task) => {
  // 1. 调用接口获取数据（假设已通过其他方式获取到接口返回的data）
  downLoadCollectApi({
    query: 'CollectTaskQuery',
    taskID: task.taskID,
    size: task.total,
  });
};

// 上传数据弹窗
const isHostAccess = isWujieEnvironment();
const uploadModalVisible = ref<boolean>(false);
const uploading = ref<boolean>(false);
const uploadForm = ref({
  taskID: '',
  taskName: '',
  dataType: 'marketRisk',
  purpose: '',
  description: '',
  createBy: ''
});

const handleUploadTaskStream = async (task) => {
  uploadForm.value = {
    taskID: task.taskID,
    taskName: task.taskName || 'default',
    dataType: 'marketRisk',
    purpose: '',
    description: '',
    createBy: isHostAccess ? getHostDisplayName() : ''
  };
  uploadModalVisible.value = true;
};
// 确认上传
const handleUploadConfirm = async () => {
  try {
    // 提交时重新读取一站式平台身份
    if (isHostAccess) {
      uploadForm.value.createBy = getHostDisplayName();
      if (!uploadForm.value.createBy) {
        message.error('获取用户信息失败，请刷新页面后重试');
        return;
      }
    }
    uploading.value = true;

    const res = await uploadTaskApi({
      query: 'UploadTaskQuery',
      taskID: uploadForm.value.taskID,
      dataType: uploadForm.value.dataType,
      purpose: uploadForm.value.purpose,
      description: uploadForm.value.description,
      createBy: uploadForm.value.createBy
    });

    if (res.status === 'OK') {
      message.success('上传成功！');
      uploadModalVisible.value = false;
      // 重置表单
      uploadForm.value = {
        taskID: '',
        taskName: '',
        dataType: 'marketRisk',
        purpose: '',
        description: '',
        createBy: ''
      };
    } else {
      message.error('上传失败：' + (res.message || '未知错误'));
    }
  } catch (error) {
    console.error('上传失败:', error);
    message.error('上传失败：' + error.message);
  } finally {
    uploading.value = false;
  }
};

const handleUploadCancel = () => {
  uploadModalVisible.value = false;
  uploadForm.value = {
    taskID: '',
    taskName: '',
    dataType: 'marketRisk',
    purpose: '',
    description: '',
    createBy: ''
  };
};

</script>

<style scoped lang="less">
.history-task-filters {
  :deep(.ant-form-item) {
    margin-bottom: 16px;
  }

  :deep(.ant-select),
  :deep(.ant-picker) {
    width: 100%;
  }
}

.history-task-filter-actions {
  display: flex;
  justify-content: flex-end;
}

.formSlot {
  width: 100%;
  display: flex;
  flex-direction: row;
  column-gap: 10px;
}

.date-select-btn {
  margin-left: 10px;
}
</style>
