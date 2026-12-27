<!-- <AccountPlaceFields v-model:country="form.country" v-model:city="form.city" /> → country with the list of its cities -->
<script setup lang="ts">
const OTHER = "other";
const country = defineModel<string>("country", { required: true });
const city = defineModel<string>("city", { required: true });
const { t } = useI18n();
const typing = ref(false);

const countries = computed(() => [
  { value: "", label: t("account.choose") },
  ...COUNTRIES.map((code) => ({ value: code, label: t(`country.${code}`) })),
]);
const names = computed(() => citiesOf(country.value));
const cities = computed(() => [
  { value: "", label: t(country.value ? "account.choose" : "account.country_first") },
  ...names.value.map((name) => ({ value: name, label: name })),
  { value: OTHER, label: t("account.city_other") },
]);
// A saved city that is not in the list is shown as typed by hand.
const byHand = computed(() => typing.value || (!!city.value && !names.value.includes(city.value)));

function chooseCountry(code?: string) {
  country.value = code ?? "";
  city.value = "";
  typing.value = false;
}

function chooseCity(name?: string) {
  typing.value = name === OTHER;
  city.value = typing.value ? "" : (name ?? "");
}
</script>

<template>
  <UiSelect
    :model-value="country"
    icon="globe"
    :label="$t('account.country')"
    :options="countries"
    @update:model-value="chooseCountry"
  />
  <div class="space-y-3">
    <UiSelect
      :model-value="byHand ? OTHER : city"
      icon="map-pin"
      :disabled="!country && !city"
      :label="$t('account.city')"
      :options="cities"
      @update:model-value="chooseCity"
    />
    <UiInput
      v-if="byHand"
      v-model="city"
      icon="pencil"
      autocomplete="address-level2"
      :maxlength="100"
      :aria-label="$t('account.city')"
      :placeholder="$t('account.city_write')"
    />
  </div>
</template>
