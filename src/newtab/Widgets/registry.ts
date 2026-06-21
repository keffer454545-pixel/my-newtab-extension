import { lazy } from 'react';

export interface WidgetMeta {
  type: string;
  name: string;
  description: string;
  component: React.LazyExoticComponent<React.ComponentType<any>>;
}

export const widgetsMeta: WidgetMeta[] = [
  {
    type: 'clock',
    name: 'Часы',
    description: 'Цифровые часы с настройкой формата',
    component: lazy(() => import('./Clock/ClockWidget')),
  },
  // здесь будут добавляться новые виджеты
];