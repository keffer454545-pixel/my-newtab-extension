// src/newtab/Canvas.tsx
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useDashboard } from '../context/DashboardContext';
import GridCell from './Grid/GridCell';
import ContextMenu from '../components/ContextMenu';
import { widgetsMeta } from './Widgets/registry';

const Canvas: React.FC = () => {
  const {
    isEditing,
    widgets,
    canvasSettings,
    hotkeySettings,
    setIsEditing,
    addWidget,
    removeWidget,
  } = useDashboard();

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: any[] } | null>(null);

  // Ref для актуальных значений в обработчике клавиш (избавляет от замыканий)
  const isEditingRef = useRef(isEditing);
  const hotkeySettingsRef = useRef(hotkeySettings);
  useEffect(() => {
    isEditingRef.current = isEditing;
    hotkeySettingsRef.current = hotkeySettings;
  }, [isEditing, hotkeySettings]);

  // Закрытие контекстного меню
  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  // Правый клик: работает только в режиме редактирования
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isEditing) return;

    const widgetSubmenu = widgetsMeta.map((w) => ({
      label: w.name,
      action: () => addWidget(w.type, e.clientX, e.clientY),
    }));

    const menuItems = [
      { label: 'Виджеты', submenu: widgetSubmenu },
      {
        label: 'Настройки полотна',
        action: () => {
          // Позже здесь откроется панель настроек
          alert('Настройки полотна будут здесь');
        },
      },
      { label: 'Выйти из редактирования', action: () => setIsEditing(false) },
    ];

    setContextMenu({ x: e.clientX, y: e.clientY, items: menuItems });
  };

  // Горячие клавиши
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const settings = hotkeySettingsRef.current;
      const toggle = settings.toggleEdit.toLowerCase().replace(/\s/g, '');
      const add = settings.addWidget.toLowerCase().replace(/\s/g, '');

      const modifiers = [
        e.ctrlKey ? 'ctrl' : '',
        e.shiftKey ? 'shift' : '',
        e.altKey ? 'alt' : '',
      ]
        .filter(Boolean)
        .join('+');
      const key = modifiers ? `${modifiers}+${e.key.toLowerCase()}` : e.key.toLowerCase();

      if (key === toggle) {
  e.preventDefault();
  setIsEditing(!isEditingRef.current);  // теперь передаём прямой boolean
} else if (key === add) {
        e.preventDefault();
        setContextMenu({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
          items: [
            {
              label: 'Виджеты',
              submenu: widgetsMeta.map((w) => ({
                label: w.name,
                action: () => addWidget(w.type, window.innerWidth / 2, window.innerHeight / 2),
              })),
            },
          ],
        });
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [addWidget, setIsEditing]);

  // Фоновый стиль: в режиме редактирования отображается сетка
  const canvasStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    backgroundColor: canvasSettings.backgroundColor,
    position: 'relative',
    overflow: 'hidden',
    backgroundImage: isEditing
      ? `linear-gradient(${canvasSettings.gridColor} ${canvasSettings.gridOpacity} 1px, transparent 1px),
         linear-gradient(90deg, ${canvasSettings.gridColor} ${canvasSettings.gridOpacity} 1px, transparent 1px)`
      : 'none',
    backgroundSize: `${canvasSettings.gridSize}px ${canvasSettings.gridSize}px`,
  };

  return (
    <div style={canvasStyle} onContextMenu={handleContextMenu}>
      {/* Подсказка для нового пользователя */}
      {!isEditing && widgets.length === 0 && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            color: '#888',
            userSelect: 'none',
          }}
        >
          <div style={{ fontSize: '2em', marginBottom: 8 }}>✨</div>
          <div>
            Нажми <b>{hotkeySettings.toggleEdit}</b> или правый клик для редактирования
          </div>
          <div style={{ fontSize: '0.9em', marginTop: 4 }}>Добавь виджеты, чтобы начать</div>
        </div>
      )}

      {/* Виджеты */}
      {widgets.map((widget) => (
        <GridCell
          key={widget.id}
          widgetId={widget.id}
          type={widget.type}
          props={widget.props}
          isEditing={isEditing}
          style={{
            position: 'absolute',
            left: widget.x,
            top: widget.y,
            width: widget.width,
            height: widget.height,
          }}
          onRemove={() => removeWidget(widget.id)}
        />
      ))}

      {/* Контекстное меню */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={closeContextMenu}
        />
      )}
    </div>
  );
};

export default Canvas;