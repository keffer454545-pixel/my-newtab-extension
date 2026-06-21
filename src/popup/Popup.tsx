import React, { useState, useEffect, useRef } from 'react';

interface Profile {
  id: string;
  name: string;
  // ...
}

const Popup: React.FC = () => {
  const [enabled, setEnabled] = useState<boolean>(true);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
  chrome.storage.local.get(
    ['customNewtabEnabled', 'profiles', 'activeProfileId'],
    (result) => {
      const enabledRaw: unknown = result.customNewtabEnabled;
      setEnabled(typeof enabledRaw === 'boolean' ? enabledRaw : true);

      const profilesRaw: unknown = result.profiles;
      const profilesArr: Profile[] = Array.isArray(profilesRaw) ? profilesRaw : [];
      setProfiles(profilesArr);

      const activeIdRaw: unknown = result.activeProfileId;
      const activeIdStr: string = typeof activeIdRaw === 'string' ? activeIdRaw : '';
      setActiveId(activeIdStr || (profilesArr[0]?.id ?? ''));
    }
  );
}, []);

  const toggleEnabled = () => {
    const newVal = !enabled;
    chrome.storage.local.set({ customNewtabEnabled: newVal });
    setEnabled(newVal);
  };

  const saveProfiles = (newProfiles: Profile[], newActiveId: string) => {
    chrome.storage.local.set({ profiles: newProfiles, activeProfileId: newActiveId });
    setProfiles(newProfiles);
    setActiveId(newActiveId);
  };

  const handleCreate = () => {
    const name = prompt('Название профиля:');
    if (!name) return;
    const id = Date.now().toString(36) + Math.random().toString(36).substr(2);
    const newProfiles = [...profiles, { id, name } as Profile];
    saveProfiles(newProfiles, id);
  };

  const handleDelete = (id: string) => {
    if (profiles.length <= 1) return;
    const newProfiles = profiles.filter(p => p.id !== id);
    saveProfiles(newProfiles, newProfiles[0].id);
  };

  const handleExport = () => {
    const profile = profiles.find(p => p.id === activeId);
    if (!profile) return;
    // Для экспорта нужно получить полные данные профиля из хранилища
    chrome.storage.local.get(['profiles'], (res) => {
      const raw: unknown = res.profiles;
      const allProfiles: Profile[] = Array.isArray(raw) ? raw : [];
      const fullProfile = allProfiles.find((p) => p.id === activeId);
      if (!fullProfile) return;
      const blob = new Blob([JSON.stringify(fullProfile, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fullProfile.name}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported: Profile = JSON.parse(ev.target?.result as string);
        if (!imported.id || !imported.name) throw new Error('Invalid');
        const newProfiles = [...profiles.filter(p => p.id !== imported.id), imported];
        saveProfiles(newProfiles, activeId);
      } catch {
        alert('Ошибка импорта');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div style={{ width: 300, padding: 10 }}>
      <h3>Управление</h3>
      <label>
        <input type="checkbox" checked={enabled} onChange={toggleEnabled} />
        Включить кастомную вкладку
      </label>

      <hr />
      <h4>Профили</h4>
      <select
        value={activeId}
        onChange={(e) => saveProfiles(profiles, e.target.value)}
        style={{ width: '100%', marginBottom: 5 }}
      >
        {profiles.map(p => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        <button onClick={handleCreate}>Создать</button>
        <button onClick={() => activeId && handleDelete(activeId)}>Удалить</button>
        <button onClick={handleExport}>Экспорт</button>
        <button onClick={() => fileInputRef.current?.click()}>Импорт</button>
        <input
          type="file"
          accept=".json"
          ref={fileInputRef}
          style={{ display: 'none' }}
          onChange={handleImport}
        />
      </div>
    </div>
  );
};

export default Popup;