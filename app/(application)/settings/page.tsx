import { Suspense } from "react";

import { SettingsSetup } from "@/src/components/settings-setup";

/* Suspense: SettingsSetup reads ?tab= via useSearchParams. */
const Settings = () => (
  <Suspense>
    <SettingsSetup />
  </Suspense>
);

export default Settings;
