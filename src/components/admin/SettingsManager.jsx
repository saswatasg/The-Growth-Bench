import React, { useState, useEffect, useCallback } from 'react';
import { Save, ChevronDown, ChevronUp } from 'lucide-react';
import { listSettings, updateSetting } from '@/lib/admin-api';

const SECTIONS = [
  {
    label: 'Contact',
    keys: ['contact_email', 'contact_phone', 'whatsapp_url'],
  },
  {
    label: 'Pricing',
    keys: ['base_price_paise'],
  },
  {
    label: 'Training',
    keys: ['next_cohort_date', 'pass_threshold', 'max_attempts', 'timer_minutes', 'question_count'],
  },
  {
    label: 'Company',
    keys: ['company_name'],
  },
];

function SettingRow({ setting, onSave }) {
  const [value, setValue] = useState(JSON.stringify(setting.setting_value));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const displayValue = (() => {
    try {
      const v = JSON.parse(value);
      return typeof v === 'string' ? v : String(v);
    } catch { return value; }
  })();

  const handleSave = async () => {
    setSaving(true);
    try {
      let parsed;
      try { parsed = JSON.parse(value); } catch { parsed = value; }
      await updateSetting(setting.setting_key, parsed, setting.description);
      setEditing(false);
      onSave();
    } catch (e) { alert('Error: ' + e.message); }
    setSaving(false);
  };

  return (
    <div className="flex items-center gap-4 py-3 border-b border-hairline-soft last:border-0">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-ink font-mono">{setting.setting_key}</div>
        {setting.description && <div className="text-xs text-mute mt-0.5">{setting.description}</div>}
      </div>
      <div className="w-48">
        {editing ? (
          <input type="text" value={value} onChange={e => setValue(e.target.value)} className="w-full px-2 py-1 text-sm font-mono bg-canvas border border-hairline-soft rounded focus:outline-none focus:ring-1 focus:ring-ink/20" />
        ) : (
          <div className="text-sm text-ink truncate">{displayValue}</div>
        )}
      </div>
      <div className="flex gap-1">
        {editing ? (
          <>
            <button onClick={handleSave} disabled={saving} className="p-1.5 rounded hover:bg-success/10 text-success"><Save className="w-4 h-4" /></button>
            <button onClick={() => { setEditing(false); setValue(JSON.stringify(setting.setting_value)); }} className="p-1.5 rounded hover:bg-soft-cloud text-mute text-xs">Cancel</button>
          </>
        ) : (
          <button onClick={() => setEditing(true)} className="px-2 py-1 text-xs border border-hairline-soft rounded hover:bg-soft-cloud text-mute">Edit</button>
        )}
      </div>
    </div>
  );
}

export default function SettingsManager() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openSections, setOpenSections] = useState(SECTIONS.map(s => s.label));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listSettings();
      setSettings(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const getSetting = (key) => settings.find(s => s.setting_key === key);
  const unsectionedKeys = settings.filter(s => !SECTIONS.some(sec => sec.keys.includes(s.setting_key))).map(s => s.setting_key);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-heading-lg text-ink">Settings</h1>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-canvas rounded-xl border border-hairline-soft p-6 animate-pulse">
              <div className="h-5 w-24 bg-soft-cloud rounded mb-4"></div>
              <div className="h-4 w-full bg-soft-cloud rounded mb-2"></div>
              <div className="h-4 w-3/4 bg-soft-cloud rounded"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {SECTIONS.map(section => {
            const isOpen = openSections.includes(section.label);
            const sectionSettings = section.keys.map(getSetting).filter(Boolean);
            if (sectionSettings.length === 0) return null;
            return (
              <div key={section.label} className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
                <button
                  onClick={() => setOpenSections(isOpen ? openSections.filter(s => s !== section.label) : [...openSections, section.label])}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-soft-cloud/50 transition-colors"
                >
                  <span className="font-display text-heading-sm text-ink">{section.label}</span>
                  {isOpen ? <ChevronUp className="w-5 h-5 text-mute" /> : <ChevronDown className="w-5 h-5 text-mute" />}
                </button>
                {isOpen && (
                  <div className="px-6 pb-4">
                    {sectionSettings.map(s => <SettingRow key={s.id} setting={s} onSave={load} />)}
                  </div>
                )}
              </div>
            );
          })}

          {unsectionedKeys.length > 0 && (
            <div className="bg-canvas rounded-xl border border-hairline-soft p-6">
              <h2 className="font-display text-heading-sm text-ink mb-4">Other Settings</h2>
              {unsectionedKeys.map(key => {
                const s = getSetting(key);
                return s ? <SettingRow key={s.id} setting={s} onSave={load} /> : null;
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
