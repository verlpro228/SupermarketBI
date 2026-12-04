<script setup lang="ts">
import type { EChartsOption } from 'echarts'
import { computed, onMounted, ref, watch } from 'vue'

import { getDashboard } from '@/api/stats'
import BaseChart from '@/components/common/BaseChart.vue'
import { EXPIRY_LEVEL_LABEL } from '@/constants'
import { useUserStore } from '@/stores/user'
import type {
  CategoryFlowItem,
  CategoryValue,
  DashboardKpi,
  ExpiryLevelCount,
  LowStockItem,
  ProductValueItem,
  TrendPoint,
} from '@/types'
import { formatMoney, formatQty } from '@/utils/format'

const userStore = useUserStore()
const isAdmin = computed(() => userStore.isAdmin)

const LEVEL_COLOR: Record<string, string> = {
  expired: '#ef5350',
  urgent: '#f5a623',
  warning: '#2b50d8',
}

const AXIS_LABEL = { color: '#9aa3b2', fontSize: 11 }
const SPLIT_LINE = { lineStyle: { color: '#f0f2f6' } }

const loading = ref(false)
const days = ref(30)

const kpi = ref<DashboardKpi>({
  product_count: 0,
  total_stock: 0,
  stock_value: null,
  expiry_count: 0,
})
const trend = ref<TrendPoint[]>([])
const categoryValue = ref<CategoryValue[]>([])
const categoryFlow = ref<CategoryFlowItem[]>([])
const expiryDistribution = ref<ExpiryLevelCount[]>([])
const topValueProducts = ref<ProductValueItem[]>([])
const lowStockProducts = ref<LowStockItem[]>([])

const cards = computed(() => {
  const list = [
    {
      key: 'product',
      label: '商品总数',
      value: formatQty(kpi.value.product_count),
      sub: '启用中的商品档案',
    },
    {
      key: 'stock',
      label: '库存总量',
      value: formatQty(kpi.value.total_stock),
      sub: '当前在库数量',
    },
  ]

  if (isAdmin.value) {
    list.push({
      key: 'value',
      label: '库存货值',
      value: formatMoney(kpi.value.stock_value),
      sub: '按当前进价估算',
    })
  }

  list.push({
    key: 'expiry',
    label: '临期商品数',
    value: formatQty(kpi.value.expiry_count),
    sub: '预警阈值内到期',
  })

  return list
})

/* ---------- 出入库趋势 ---------- */
const trendOption = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'axis' },
  legend: { data: ['入库量', '出库量'], top: 0, itemWidth: 12, itemHeight: 8 },
  grid: { left: 12, right: 24, top: 44, bottom: 10, containLabel: true },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: trend.value.map((item) => item.label),
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#e9ecf2' } },
    axisLabel: {
      ...AXIS_LABEL,
      formatter: (value: string) => value.slice(5),
      rotate: trend.value.length > 45 ? 45 : 0,
    },
  },
  yAxis: {
    type: 'value',
    splitLine: SPLIT_LINE,
    axisLabel: AXIS_LABEL,
  },
  series: [
    {
      name: '入库量',
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: trend.value.map((item) => item.inbound),
      itemStyle: { color: '#2b50d8' },
      lineStyle: { width: 2.5 },
      areaStyle: { color: 'rgba(43, 80, 216, 0.10)' },
    },
    {
      name: '出库量',
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: trend.value.map((item) => item.outbound),
      itemStyle: { color: '#f5a623' },
      lineStyle: { width: 2.5 },
      areaStyle: { color: 'rgba(245, 166, 35, 0.10)' },
    },
  ],
}))

/* ---------- 分类库存货值占比 ---------- */
const pieOption = computed<EChartsOption>(() => ({
  color: ['#2b50d8', '#7c93e6', '#34c3c3', '#f5a623', '#ef5350', '#9aa3b2'],
  tooltip: {
    trigger: 'item',
    formatter: (params) => {
      const data = params as { name: string; value: number; percent: number }
      return `${data.name}<br/>${formatMoney(data.value)}（${data.percent}%）`
    },
  },
  legend: {
    bottom: 0,
    width: '92%',
    itemWidth: 9,
    itemHeight: 9,
    itemGap: 10,
    textStyle: { fontSize: 11, color: '#6b7280' },
  },
  series: [
    {
      type: 'pie',
      radius: ['44%', '68%'],
      center: ['50%', '42%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      data: categoryValue.value.map((item) => ({
        name: item.category,
        value: item.value,
      })),
    },
  ],
}))

/* ---------- 分类出入库对比 ---------- */
const flowOption = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { data: ['入库量', '出库量'], top: 0, itemWidth: 12, itemHeight: 8 },
  grid: { left: 10, right: 20, top: 44, bottom: 6, containLabel: true },
  xAxis: {
    type: 'category',
    data: categoryFlow.value.map((item) => item.category),
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#e9ecf2' } },
    axisLabel: AXIS_LABEL,
  },
  yAxis: [
    { type: 'value', name: '入库', nameTextStyle: AXIS_LABEL, splitLine: SPLIT_LINE, axisLabel: AXIS_LABEL },
    { type: 'value', name: '出库', nameTextStyle: AXIS_LABEL, splitLine: { show: false }, axisLabel: AXIS_LABEL },
  ],
  series: [
    {
      name: '入库量',
      type: 'bar',
      yAxisIndex: 0,
      barMaxWidth: 20,
      itemStyle: { color: '#2b50d8', borderRadius: [6, 6, 0, 0] },
      data: categoryFlow.value.map((item) => item.inbound),
    },
    {
      name: '出库量',
      type: 'bar',
      yAxisIndex: 1,
      barMaxWidth: 20,
      itemStyle: { color: '#f5a623', borderRadius: [6, 6, 0, 0] },
      data: categoryFlow.value.map((item) => item.outbound),
    },
  ],
}))

/* ---------- 临期批次分档 ---------- */
const expiryOption = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'item', formatter: '{b}: {c} 个批次（{d}%）' },
  legend: { bottom: 0, itemWidth: 9, itemHeight: 9, textStyle: { fontSize: 11, color: '#6b7280' } },
  series: [
    {
      type: 'pie',
      radius: ['52%', '74%'],
      center: ['50%', '44%'],
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      data: expiryDistribution.value.map((item) => ({
        name: EXPIRY_LEVEL_LABEL[item.level] ?? item.level,
        value: item.count,
        itemStyle: { color: LEVEL_COLOR[item.level] ?? '#c0c8d6' },
      })),
    },
  ],
}))

/* ---------- 库存货值 Top 10 ---------- */
const valueOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    valueFormatter: (value) => formatMoney(value as number),
  },
  grid: { left: 6, right: 62, top: 10, bottom: 6, containLabel: true },
  xAxis: { type: 'value', splitLine: SPLIT_LINE, axisLabel: AXIS_LABEL },
  yAxis: {
    type: 'category',
    inverse: true,
    data: topValueProducts.value.map((item) => item.name),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: '#4b5563', fontSize: 11, width: 92, overflow: 'truncate' },
  },
  series: [
    {
      type: 'bar',
      barMaxWidth: 14,
      itemStyle: { color: '#5c7ae0', borderRadius: [0, 7, 7, 0] },
      label: {
        show: true,
        position: 'right',
        color: '#8a94a6',
        fontSize: 10,
        formatter: (params) => formatMoney(Number(params.value)),
      },
      data: topValueProducts.value.map((item) => item.value),
    },
  ],
}))

/* ---------- 低库存缺口 Top 10 ---------- */
const lowStockOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    valueFormatter: (value) => `${formatQty(value as number)}`,
  },
  grid: { left: 6, right: 52, top: 10, bottom: 6, containLabel: true },
  xAxis: { type: 'value', splitLine: SPLIT_LINE, axisLabel: AXIS_LABEL },
  yAxis: {
    type: 'category',
    inverse: true,
    data: lowStockProducts.value.map((item) => item.name),
    axisTick: { show: false },
    axisLine: { show: false },
    axisLabel: { color: '#4b5563', fontSize: 11, width: 92, overflow: 'truncate' },
  },
  series: [
    {
      type: 'bar',
      barMaxWidth: 14,
      itemStyle: { color: '#f28b82', borderRadius: [0, 7, 7, 0] },
      label: {
        show: true,
        position: 'right',
        color: '#c9705f',
        fontSize: 10,
        formatter: (params) => formatQty(Number(params.value)),
      },
      data: lowStockProducts.value.map((item) => item.gap),
    },
  ],
}))

const isEmptyPie = computed(() => categoryValue.value.length === 0)

async function fetchData() {
  loading.value = true
  try {
    const { data } = await getDashboard(days.value)
    kpi.value = data.kpi
    trend.value = data.trend
    categoryValue.value = data.category_value
    categoryFlow.value = data.category_flow
    expiryDistribution.value = data.expiry_distribution
    topValueProducts.value = data.top_value_products
    lowStockProducts.value = data.low_stock_products
  } finally {
    loading.value = false
  }
}

watch(days, fetchData)
onMounted(fetchData)
</script>

<template>
  <div v-loading="loading">
    <div class="toolbar">
      <span class="toolbar-sub">库存概览与流动趋势</span>
      <el-radio-group v-model="days">
        <el-radio-button :value="7">近 7 天</el-radio-button>
        <el-radio-button :value="30">近 30 天</el-radio-button>
        <el-radio-button :value="90">近 90 天</el-radio-button>
      </el-radio-group>
    </div>

    <!-- KPI：合并为一条，竖线分隔 -->
    <div class="kpi-card">
      <div v-for="card in cards" :key="card.key" class="kpi-item">
        <div class="kpi-label">{{ card.label }}</div>
        <div class="kpi-value">{{ card.value }}</div>
        <div class="kpi-sub">{{ card.sub }}</div>
      </div>
    </div>

    <!-- 第一组：趋势 + 分类货值 -->
    <el-row :gutter="16">
      <el-col :xs="24" :md="isAdmin ? 16 : 24">
        <div class="panel-card">
          <div class="panel-head">
            <span class="panel-title">出入库趋势</span>
            <span class="panel-extra">近 {{ days }} 天</span>
          </div>
          <BaseChart :option="trendOption" height="320px" />
        </div>
      </el-col>
      <el-col v-if="isAdmin" :xs="24" :md="8">
        <div class="panel-card">
          <div class="panel-head">
            <span class="panel-title">分类库存货值占比</span>
          </div>
          <BaseChart v-if="!isEmptyPie" :option="pieOption" height="320px" />
          <el-empty v-else description="暂无库存数据" :image-size="70" />
        </div>
      </el-col>
    </el-row>

    <!-- 第二组：分类出入库对比 + 临期分档 -->
    <el-row :gutter="16">
      <el-col :xs="24" :md="12">
        <div class="panel-card">
          <div class="panel-head">
            <span class="panel-title">分类出入库对比</span>
          </div>
          <BaseChart v-if="categoryFlow.length" :option="flowOption" height="300px" />
          <el-empty v-else description="所选区间暂无出入库记录" :image-size="70" />
        </div>
      </el-col>
      <el-col :xs="24" :md="12">
        <div class="panel-card">
          <div class="panel-head">
            <span class="panel-title">临期批次分档</span>
          </div>
          <BaseChart v-if="expiryDistribution.length" :option="expiryOption" height="300px" />
          <el-empty v-else description="暂无临期批次" :image-size="70" />
        </div>
      </el-col>
    </el-row>

    <!-- 第三组：货值排行 + 低库存排行 -->
    <el-row :gutter="16">
      <el-col v-if="isAdmin" :xs="24" :md="12">
        <div class="panel-card">
          <div class="panel-head">
            <span class="panel-title">库存货值 Top 10 商品</span>
          </div>
          <BaseChart v-if="topValueProducts.length" :option="valueOption" height="320px" />
          <el-empty v-else description="暂无库存数据" :image-size="70" />
        </div>
      </el-col>
      <el-col :xs="24" :md="isAdmin ? 12 : 24">
        <div class="panel-card">
          <div class="panel-head">
            <span class="panel-title">低库存缺口 Top 10</span>
          </div>
          <BaseChart v-if="lowStockProducts.length" :option="lowStockOption" height="320px" />
          <el-empty v-else description="库存充足，暂无低库存商品" :image-size="70" />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.toolbar-sub {
  font-size: 13px;
  color: #8a94a6;
}

/* ---------- KPI 合并条 ---------- */
.kpi-card {
  display: flex;
  margin-bottom: 16px;
  background: #fff;
  border: 1px solid #eef0f5;
  border-radius: var(--app-card-radius);
  box-shadow: var(--app-card-shadow);
  overflow: hidden;
}

.kpi-item {
  flex: 1;
  min-width: 0;
  padding: 20px 24px;

  & + & {
    border-left: 1px solid var(--app-line);
  }
}

.kpi-label {
  font-size: 13px;
  color: #8a94a6;
}

.kpi-value {
  margin: 8px 0 6px;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  color: #1e3a8a;
  font-variant-numeric: tabular-nums;
}

.kpi-sub {
  font-size: 12px;
  color: #a3adbf;
}

/* ---------- 图表面板 ---------- */
.panel-card {
  margin-bottom: 16px;
}

@media (max-width: 768px) {
  .kpi-card {
    flex-wrap: wrap;
  }

  .kpi-item {
    flex: 1 1 50%;
  }

  .kpi-item:nth-child(odd) {
    border-left: none;
  }

  .kpi-item:nth-child(n + 3) {
    border-top: 1px solid var(--app-line);
  }
}
</style>
