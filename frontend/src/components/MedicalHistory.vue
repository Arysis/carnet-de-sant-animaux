<template>
  <div class="card">
    <h3 style="margin-top:0">Dossier médical</h3>
    <div class="form-row">
      <div>
        <div class="label">Antécédents</div>
        <textarea class="textarea" rows="4" v-model="local.antecedents" />
      </div>
      <div>
        <div class="label">Traitements</div>
        <textarea class="textarea" rows="4" v-model="local.treatments" />
      </div>
    </div>
    <div style="margin-top:8px">
      <div class="label">Notes</div>
      <textarea class="textarea" rows="3" v-model="local.notes" />
    </div>
    <div class="actions" style="margin-top:10px">
      <button class="btn primary" @click="save">Enregistrer</button>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue';

const props = defineProps({
  modelValue: { type: Object, required: true }
});
const emit = defineEmits(['update:modelValue', 'save']);

const local = reactive({ antecedents: '', treatments: '', notes: '' });

watch(() => props.modelValue, (v) => {
  Object.assign(local, v || { antecedents: '', treatments: '', notes: '' });
}, { immediate: true, deep: true });

const save = () => {
  emit('update:modelValue', { ...local });
  emit('save');
};
</script>
