<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { useMasterStore } from './stores/master'
import { onMounted } from 'vue'

const router = useRouter()
const route  = useRoute()
const masterStore = useMasterStore()

onMounted(() => {
  masterStore.fetchMaster()
})

const tabs = [
  { label: '📥 Nhập Kho (Inbound)',  path: '/inbound' },
  { label: '📤 Xuất/Mượn (Outbound)', path: '/outbound' },
  { label: '📊 Tồn Kho (Inventory)', path: '/inventory' },
  { label: '🗑️ Báo Phế (Scrap)',     path: '/scrap'    },
]
</script>

<template>
  <div style="min-height: 100vh; display: flex; flex-direction: column;">
    <!-- ── Navigation Bar ── -->
    <nav class="nav-tab-bar">
      <span class="logo-text">🔧 模制具系统</span>
      <el-button
        v-for="tab in tabs"
        :key="tab.path"
        :type="route.path === tab.path ? 'primary' : 'default'"
        :plain="route.path !== tab.path"
        round
        size="default"
        @click="router.push(tab.path)"
        style="font-weight: 600;"
      >
        {{ tab.label }}
      </el-button>
    </nav>

    <!-- ── Page Content ── -->
    <main style="flex: 1; padding: 12px;">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from,
.fade-leave-to    { opacity: 0; }
</style>
