import { createRouter, createWebHistory } from 'vue-router'
import InboundView  from '../views/InboundView.vue'
import OutboundView from '../views/OutboundView.vue'
import InventoryView from '../views/InventoryView.vue'
import MoldScrap    from '../views/MoldScrap.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/',         redirect: '/inbound' },
    { path: '/inbound',  name: 'Inbound',   component: InboundView  },
    { path: '/outbound', name: 'Outbound',  component: OutboundView },
    { path: '/inventory',name: 'Inventory', component: InventoryView },
    { path: '/scrap',    name: 'Scrap',     component: MoldScrap    },
  ],
})

export default router
