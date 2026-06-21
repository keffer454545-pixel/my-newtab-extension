import React, { Suspense } from 'react';
import { widgetsMeta } from '../Widgets/registry';

interface GridCellProps {
  widgetId: string;
  type: string;
  props: any;
  isEditing: boolean;
  style?: React.CSSProperties;
  onRemove?: () => void;
}

const GridCell: React.FC<GridCellProps> = ({ widgetId, type, props, isEditing, style, onRemove }) => {
  const meta = widgetsMeta.find(w => w.type === type);
  if (!meta) return <div style={style}>Виджет {type} не найден</div>;
  const WidgetComponent = meta.component;

  return (
    <div style={{ ...style, border: isEditing ? '2px dashed blue' : 'none', position: 'relative' }}>
      {isEditing && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove?.(); }}
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            zIndex: 10,
            background: 'red',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: 20,
            height: 20,
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      )}
      <Suspense fallback={<div>Загрузка...</div>}>
        <WidgetComponent {...props} />
      </Suspense>
    </div>
  );
};

export default GridCell;