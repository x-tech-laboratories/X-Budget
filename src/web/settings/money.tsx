// The Money section under General in Settings: the currency, the locale numbers are written in, and decimal places.

// ── Imports ──────────────────────────────────────────────────────────────────

import type { PageSettingsProps } from "@x-tech-laboratories/x-app/app/web/app_page";
import { currency_options, format_money, money_decimals } from "@x-tech-laboratories/x-app/money";
import type { SettingsSection } from "@x-tech-laboratories/x-app/web/react/layout";
import { SettingRows, type LiveShow } from "@x-tech-laboratories/x-app/web/react/setting_rows";

import { settings_shown } from "../../shared/settings.ts";

// ── Money ────────────────────────────────────────────────────────────────────

// Every currency, named in the locale set; a code the list lacks stays, shown as it is.
const derive: Record<string, (settings: Record<string, unknown>) => LiveShow> = {
  currency: (settings) => ({ choices: currency_options(String(settings.locale ?? "") || undefined).map(([value, label]) => ({ value, label })) }),
};

export function money_settings({ settings, set_setting }: PageSettingsProps): SettingsSection[] {
  const currency = String(settings.currency || "USD");
  const locale = String(settings.locale ?? "");
  const decimals = money_decimals(settings.decimals);
  return [{
    id: "money",
    heading: "Money",
    hint: `Amounts look like ${format_money(-1234.5, { currency, locale, decimals })}.`,
    content: (
      <>
        <SettingRows specs={settings_shown} keys={["currency", "locale", "decimals"]} settings={settings} set_setting={set_setting} derive={derive} />
      </>
    ),
  }];
}
