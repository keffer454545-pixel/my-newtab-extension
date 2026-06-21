import React, { useState, useRef, useEffect } from 'react';

interface MenuItem {
  label: string;
  action?: () => void;
  submenu?: MenuItem[];
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, items, onClose }) => {
  const [submenuVisible, setSubmenuVisible] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const handleItemClick = (item: MenuItem) => {
    if (item.submenu) {
      setSubmenuVisible(submenuVisible === item.label ? null : item.label);
    } else if (item.action) {
      item.action();
      onClose();
    }
  };

  const style: React.CSSProperties = {
    position: 'fixed',
    top: y,
    left: x,
    background: 'white',
    border: '1px solid #ccc',
    borderRadius: '4px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
    zIndex: 10000,
    minWidth: '150px',
  };

  return (
    <div ref={menuRef} style={style}>
      {items.map((item, idx) => (
        <div
          key={idx}
          onClick={() => handleItemClick(item)}
          style={{
            padding: '8px 16px',
            cursor: 'pointer',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
          onMouseEnter={() => item.submenu && setSubmenuVisible(item.label)}
          onMouseLeave={() => item.submenu && setSubmenuVisible(null)}
        >
          <span>{item.label}</span>
          {item.submenu && <span>▶</span>}
          {submenuVisible === item.label && item.submenu && (
            <div style={{
              position: 'absolute',
              left: '100%',
              top: 0,
              background: 'white',
              border: '1px solid #ccc',
              borderRadius: '4px',
              minWidth: '150px',
              zIndex: 10001,
            }}>
              {item.submenu.map((sub, subIdx) => (
                <div
                  key={subIdx}
                  onClick={(e) => {
                    e.stopPropagation();
                    sub.action?.();
                    onClose();
                  }}
                  style={{ padding: '8px 16px', cursor: 'pointer' }}
                >
                  {sub.label}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default ContextMenu;