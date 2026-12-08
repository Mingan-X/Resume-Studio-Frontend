<script setup lang="ts">
import RequestState from '@/shared/ui/RequestState.vue';

import { useReport } from '../api/useReport';
import EligibilityGroups from './EligibilityGroups.vue';
import ReportHistory from './ReportHistory.vue';
import ReportProfile from './ReportProfile.vue';
import ReportRecommendations from './ReportRecommendations.vue';
import ReportRecompute from './ReportRecompute.vue';
import ReportSummary from './ReportSummary.vue';
import StructuredResume from './StructuredResume.vue';
const props = defineProps<{ reportId: string }>();
const query = useReport(() => props.reportId);
</script>
<template>
  <RequestState :pending="query.isPending.value" :error="query.error.value" @retry="query.refetch()"
    ><div v-if="query.data.value" class="report">
      <ReportSummary :report="query.data.value" /><StructuredResume
        :content="query.data.value.content"
      /><ReportProfile :content="query.data.value.content" /><ReportRecommendations
        :content="query.data.value.content"
        :presentation="query.data.value.presentation"
      /><EligibilityGroups
        :content="query.data.value.content"
        :presentation="query.data.value.presentation"
      /><ReportRecompute :report="query.data.value" /><ReportHistory
        :report-id="query.data.value.id"
      /></div
  ></RequestState>
</template>
<style scoped>
.report {
  max-width: 76rem;
}
</style>
