import { ClipboardList, Utensils } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/src/components/Card';
import { Screen } from '@/src/components/Screen';

type PlansTab = 'plans' | 'meals';

export default function PlansScreen() {
  const [activeTab, setActiveTab] = useState<PlansTab>('plans');

  return (
    <Screen>
      <View className="mb-4">
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Planes y Platos
        </Text>
        <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Organiza tus plantillas de dieta y comidas frecuentes
        </Text>
      </View>

      <View className="mb-5 flex-row rounded-xl bg-slate-200 p-1 dark:bg-slate-800">
        {(
          [
            { key: 'plans', label: 'Planes de Dieta' },
            { key: 'meals', label: 'Platos Frecuentes' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              className={`flex-1 items-center rounded-lg py-2 ${
                active ? 'bg-white dark:bg-slate-900' : ''
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  active
                    ? 'text-slate-900 dark:text-slate-50'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Card className="items-center py-8">
        <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950">
          {activeTab === 'plans' ? (
            <ClipboardList size={24} color="#10b981" />
          ) : (
            <Utensils size={24} color="#10b981" />
          )}
        </View>
        <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
          {activeTab === 'plans'
            ? 'Aún no tienes planes de dieta'
            : 'Aún no tienes platos frecuentes'}
        </Text>
        <Text className="mt-1.5 px-4 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
          {activeTab === 'plans'
            ? 'En el Sprint 3 podrás crear plantillas de menú diario y aplicarlas a Hoy con un solo toque.'
            : 'En el Sprint 3 podrás guardar combinaciones frecuentes de alimentos para cargarlas más rápido.'}
        </Text>
      </Card>
    </Screen>
  );
}
