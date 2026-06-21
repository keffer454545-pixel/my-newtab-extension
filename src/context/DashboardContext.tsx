import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface WidgetInstance {
  id: string;
  type: string;
  props: Record<string, any>;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CanvasSettings {
  backgroundColor: string;
  gridColor: string;
  gridSize: number;
  gridOpacity: number;
}

export interface HotkeySettings {
  toggleEdit: string;
  addWidget: string;
  deleteWidget: string;
}

export interface Profile {
  id: string;
  name: string;
  widgets: WidgetInstance[];
  canvasSettings: CanvasSettings;
  hotkeySettings: HotkeySettings;
}

interface DashboardContextType {
  // Состояние
  isEditing: boolean;
  widgets: WidgetInstance[];
  canvasSettings: CanvasSettings;
  hotkeySettings: HotkeySettings;
  profiles: Profile[];
  activeProfileId: string;

  // Действия
  setIsEditing: (v: boolean) => void;
  addWidget: (type: string, x: number, y: number) => void;
  removeWidget: (id: string) => void;
  updateWidgetPosition: (id: string, x: number, y: number) => void;
  updateWidgetProps: (id: string, props: Record<string, any>) => void;
  updateCanvasSettings: (s: Partial<CanvasSettings>) => void;
  saveProfile: () => void;
  createProfile: (name: string) => void;
  deleteProfile: (id: string) => void;
  switchProfile: (id: string) => void;
  exportProfile: () => void;
  importProfile: (file: File) => void;
}

const DashboardContext = createContext<DashboardContextType>(null!);

const DEFAULT_CANVAS: CanvasSettings = {
  backgroundColor: '#f0f0f0',
  gridColor: '#cccccc',
  gridSize: 50,
  gridOpacity: 0.5,
};

const DEFAULT_HOTKEYS: HotkeySettings = {
  toggleEdit: 'Ctrl+Shift+Z',
  addWidget: 'Ctrl+Shift+X',
  deleteWidget: 'Delete',
};

const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [widgets, setWidgets] = useState<WidgetInstance[]>([]);
  const [canvasSettings, setCanvasSettings] = useState<CanvasSettings>(DEFAULT_CANVAS);
  const [hotkeySettings, setHotkeySettings] = useState<HotkeySettings>(DEFAULT_HOTKEYS);
  const [isEditing, setIsEditing] = useState(false);

  // Загружаем профили из storage при старте
  // Слушаем изменения storage (переключение профиля из popup)
useEffect(() => {
  const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }) => {
    if (changes.activeProfileId) {
      const newActiveId = changes.activeProfileId.newValue as string;
      chrome.storage.local.get(['profiles'], (res) => {
        const profilesArr: Profile[] = Array.isArray(res.profiles) ? res.profiles : [];
        setProfiles(profilesArr);
        const targetProfile = profilesArr.find(p => p.id === newActiveId);
        if (targetProfile) {
          setActiveProfileId(newActiveId);
          loadProfileData(targetProfile);
        }
      });
    }
    // также можно реагировать на изменения profiles (импорт/удаление)
    if (changes.profiles) {
      const newProfiles = changes.profiles.newValue as Profile[] | undefined;
      if (Array.isArray(newProfiles)) {
        setProfiles(newProfiles);
        // если текущий activeProfileId больше не существует, переключимся на первый
        if (!newProfiles.find(p => p.id === activeProfileId)) {
          const firstId = newProfiles[0]?.id;
          if (firstId) {
            setActiveProfileId(firstId);
            loadProfileData(newProfiles[0]);
          }
        }
      }
    }
  };

  chrome.storage.onChanged.addListener(handleStorageChange);
  return () => chrome.storage.onChanged.removeListener(handleStorageChange);
}, [activeProfileId]); // activeProfileId в зависимостях, чтобы иметь актуальный внутри

  const loadProfileData = (profile: Profile) => {
    setWidgets(profile.widgets);
    setCanvasSettings(profile.canvasSettings);
    setHotkeySettings(profile.hotkeySettings);
  };

  const persistProfiles = useCallback((newProfiles: Profile[], newActiveId: string) => {
    chrome.storage.local.set({ profiles: newProfiles, activeProfileId: newActiveId });
  }, []);

  // Автосохранение профиля при изменениях
  const saveProfile = useCallback(() => {
    const updatedProfiles = profiles.map(p => 
      p.id === activeProfileId 
        ? { ...p, widgets, canvasSettings, hotkeySettings } 
        : p
    );
    setProfiles(updatedProfiles);
    persistProfiles(updatedProfiles, activeProfileId);
  }, [profiles, activeProfileId, widgets, canvasSettings, hotkeySettings, persistProfiles]);

  // Вызываем saveProfile при каждом изменении данных, но с дебаунсом (в useEffect)
  useEffect(() => {
    const timer = setTimeout(saveProfile, 300);
    return () => clearTimeout(timer);
  }, [widgets, canvasSettings, hotkeySettings, saveProfile]);

  const addWidget = useCallback((type: string, x: number, y: number) => {
    const newWidget: WidgetInstance = {
      id: generateId(),
      type,
      props: getDefaultProps(type),
      x,
      y,
      width: 300,
      height: 150,
    };
    setWidgets(prev => [...prev, newWidget]);
  }, []);

  const removeWidget = useCallback((id: string) => {
    setWidgets(prev => prev.filter(w => w.id !== id));
  }, []);

  const updateWidgetPosition = useCallback((id: string, x: number, y: number) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, x, y } : w));
  }, []);

  const updateWidgetProps = useCallback((id: string, props: Record<string, any>) => {
    setWidgets(prev => prev.map(w => w.id === id ? { ...w, props: { ...w.props, ...props } } : w));
  }, []);

  const updateCanvasSettings = useCallback((s: Partial<CanvasSettings>) => {
    setCanvasSettings(prev => ({ ...prev, ...s }));
  }, []);

  const createProfile = useCallback((name: string) => {
    const newProfile: Profile = {
      id: generateId(),
      name,
      widgets: [],
      canvasSettings: DEFAULT_CANVAS,
      hotkeySettings: DEFAULT_HOTKEYS,
    };
    const newProfiles = [...profiles, newProfile];
    setProfiles(newProfiles);
    persistProfiles(newProfiles, activeProfileId);
  }, [profiles, activeProfileId, persistProfiles]);

  const deleteProfile = useCallback((id: string) => {
    if (profiles.length <= 1) return;
    const newProfiles = profiles.filter(p => p.id !== id);
    const newActiveId = newProfiles[0].id;
    setProfiles(newProfiles);
    setActiveProfileId(newActiveId);
    const prof = newProfiles[0];
    loadProfileData(prof);
    persistProfiles(newProfiles, newActiveId);
  }, [profiles, persistProfiles]);

  const switchProfile = useCallback((id: string) => {
    const prof = profiles.find(p => p.id === id);
    if (!prof) return;
    setActiveProfileId(id);
    loadProfileData(prof);
    persistProfiles(profiles, id);
  }, [profiles, persistProfiles]);

  const exportProfile = useCallback(() => {
    const prof = profiles.find(p => p.id === activeProfileId);
    if (!prof) return;
    const blob = new Blob([JSON.stringify(prof, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prof.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [profiles, activeProfileId]);

  const importProfile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported: Profile = JSON.parse(e.target?.result as string);
        if (!imported.id || !imported.name) throw new Error('Invalid profile');
        const newProfiles = [...profiles.filter(p => p.id !== imported.id), imported];
        setProfiles(newProfiles);
        persistProfiles(newProfiles, activeProfileId);
      } catch (err) {
        alert('Некорректный файл профиля');
      }
    };
    reader.readAsText(file);
  }, [profiles, activeProfileId, persistProfiles]);

  const value: DashboardContextType = {
    isEditing,
    widgets,
    canvasSettings,
    hotkeySettings,
    profiles,
    activeProfileId,
    setIsEditing,
    addWidget,
    removeWidget,
    updateWidgetPosition,
    updateWidgetProps,
    updateCanvasSettings,
    saveProfile,
    createProfile,
    deleteProfile,
    switchProfile,
    exportProfile,
    importProfile,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => useContext(DashboardContext);

// Вспомогательная: дефолтные пропсы для каждого типа виджета
function getDefaultProps(type: string): Record<string, any> {
  switch (type) {
    case 'clock':
      return { timeFormat: '24h', showSeconds: true };
    default:
      return {};
  }
}